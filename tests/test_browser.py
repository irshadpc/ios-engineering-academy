from playwright.sync_api import sync_playwright
import mimetypes
from pathlib import Path
root=Path(__file__).resolve().parents[1]
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
        page=browser.new_page(viewport={'width':390,'height':844}); errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
        def serve(route):
            from urllib.parse import urlsplit
            path=urlsplit(route.request.url).path.lstrip('/') or 'index.html'
            f=root/'site'/path
            if f.is_file(): route.fulfill(status=200,body=f.read_bytes(),content_type=mimetypes.guess_type(f.name)[0] or 'application/octet-stream')
            else: route.fulfill(status=404,body='not found')
        page.route('https://academy.test/**',serve)
        page.goto('https://academy.test/');page.get_by_role('heading',name='iOS Engineering Academy').wait_for()
        page.click('#curriculum-toggle');page.select_option('#role','architect');page.get_by_role('heading',name='Systems Architect path').wait_for()
        page.goto('https://academy.test/#values');page.get_by_role('heading',name='Swift values and money').wait_for()
        page.get_by_role('button',name='Analyze',exact=True).click();assert not page.locator('#feedback').is_visible();page.locator('[data-choice="1"]').click();assert 'Correct' in page.locator('#feedback').inner_text()
        page.get_by_role('button',name='Practice',exact=True).click();page.select_option('#scenario','conflict');page.click('#run');assert 'conflict' in page.locator('#result').inner_text()
        page.get_by_role('button',name='Demonstrate',exact=True).click();page.fill('#evidence','local test attempt');page.click('#record');page.reload();page.get_by_role('button',name='Demonstrate',exact=True).click();page.wait_for_selector('#evidence');assert page.locator('#evidence').input_value()=='local test attempt'
        assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
        page.goto('https://academy.test/#incidents');page.get_by_role('heading',name='Incident studio').wait_for();page.locator('[data-incident="0"][data-answer="1"]').click();assert 'Correct' in page.locator('#incident-0').inner_text()
        assert not errors,errors
        browser.close();print('PASS: mobile viewport, navigation, role path, quiz feedback, replay, persistence, incident, no page errors')
finally: pass
