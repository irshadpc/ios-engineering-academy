from playwright.sync_api import sync_playwright
import mimetypes, os
from pathlib import Path
root=Path(__file__).resolve().parents[1]
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/usr/bin/chromium'),args=['--no-sandbox'])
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
        for width in (320,390,768,1440):
            page.set_viewport_size({'width':width,'height':844})
            page.goto('https://academy.test/#playground')
            card=page.locator('article').filter(has=page.get_by_role('heading',name='ARC and closure ownership'))
            card.get_by_role('link').click()
            page.get_by_role('heading',name='ARC and closure ownership').wait_for()
            lab=page.locator('section[aria-labelledby="arc-lab-title"]')
            assert not lab.is_visible()
            practice=page.get_by_role('button',name='Practice',exact=True)
            practice.focus(); page.keyboard.press('Enter')
            lab.wait_for()
            result=lab.get_by_role('status')
            reveal=lab.get_by_role('button',name='Reveal outcome')
            reveal.focus(); page.keyboard.press('Enter')
            assert result.inner_text()=='' and not lab.locator('select[name=prediction]').evaluate('(el)=>el.validity.valid')
            for dark in (False,True):
                page.evaluate("(dark)=>document.documentElement.dataset.theme=dark?'dark':'light'",dark)
                for capture, message in (
                    ('strong','can refresh it after dismissal'),
                    ('weak','weak self is nil'),
                    ('none','cannot refresh the screen')
                ):
                    lab.locator('select[name=capture]').select_option(capture)
                    for queued in (False,True):
                        lab.get_by_role('checkbox').set_checked(queued)
                        assert result.inner_text()==''
                        lab.locator('select[name=prediction]').select_option(
                            'alive' if (capture=='strong' and queued) else 'deinit')
                        reveal.focus(); page.keyboard.press('Enter')
                        assert result.inner_text().startswith('Correct.')
                        assert (message if queued else 'No callback was queued') in result.inner_text()
                        assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
                lab.locator('select[name=prediction]').select_option('alive')
                reveal.click()
                assert result.inner_text().startswith('Not quite.')
                lab.get_by_role('button',name='Reset').click()
                assert lab.locator('select[name=capture]').input_value()=='strong'
                assert lab.get_by_role('checkbox').is_checked()
                assert lab.locator('select[name=prediction]').input_value()==''
                assert result.inner_text()==''
            page.reload()
            page.get_by_role('button',name='Practice',exact=True).click()
            assert result.inner_text()==''
        print('PASS: ARC lesson and Playground, prediction gate, six cases, reset, keyboard, light/dark and four viewport sizes')
        for width in (320,390,768,1440):
            page.set_viewport_size({'width':width,'height':844})
            page.goto('https://academy.test/#playground')
            card=page.locator('article').filter(has=page.get_by_role('heading',name='Swift values and money',exact=True))
            card.get_by_role('link').click()
            lab=page.locator('section[aria-labelledby="cow-title"]')
            assert not lab.is_visible()
            page.get_by_role('button',name='Practice',exact=True).press('Enter')
            lab.wait_for()
            target=lab.locator('#cow-target')
            prediction=lab.locator('#cow-prediction')
            reveal=lab.get_by_role('button',name='Reveal array values')
            status=lab.get_by_role('status')
            reveal.press('Enter')
            assert not prediction.evaluate('(el)=>el.validity.valid') and not status.inner_text()
            for theme in ('dark','light'):
                page.evaluate('(t)=>document.documentElement.dataset.theme=t',theme)
                for action in ('copy','original','neither'):
                    target.select_option(action)
                    prediction.select_option(action)
                    reveal.press('Enter')
                    a='1250, 500'+(', 250' if action=='original' else '')
                    b='1250, 500'+(', 250' if action=='copy' else '')
                    assert status.inner_text().startswith(f'Correct. Original: [{a}]. Copy: [{b}].')
                    assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
                prediction.select_option('both')
                reveal.click()
                assert status.inner_text().startswith('Not quite.')
                lab.get_by_role('button',name='Reset').click()
                assert not status.inner_text() and not prediction.input_value() and target.input_value()=='copy'
            page.reload()
            page.get_by_role('button',name='Practice',exact=True).click()
            assert not status.inner_text()
        print('PASS: copy-on-write, prediction gate, three outcomes, reset, keyboard, both themes and four widths')
        for width in (320,390,768,1440):
            for theme in ('dark','light'):
                page.set_viewport_size({'width':width,'height':844})
                page.goto('https://academy.test/#review')
                heading=page.get_by_role('heading',name='Review queue')
                heading.wait_for()
                page.evaluate("(t)=>{localStorage.setItem('uea-theme',t);document.documentElement.dataset.theme=t}",theme)
                recorded=page.evaluate("JSON.parse(localStorage.getItem('uea-ios-v1')).values.evidence")
                history_length=page.evaluate('history.length')
                skip=page.get_by_role('link',name='Skip to learning')
                skip.focus()
                skip.press('Enter')
                assert page.evaluate("location.hash")=='#review'
                assert page.evaluate('history.length')==history_length
                assert page.evaluate("document.activeElement.id")=='main'
                assert heading.is_visible()
                if width<=760 and not page.locator('#search').is_visible():
                    page.locator('#curriculum-toggle').click()
                page.fill('#search','copy-on-write')
                nav=page.locator('#nav')
                live=nav.get_by_role('link',name='Copy-on-write · Values → Practice')
                assert live.is_visible()
                assert nav.get_by_text('Copy-on-write, exclusivity and dynamic dispatch · planned',exact=True).is_visible()
                assert nav.get_by_role('link',name='Copy-on-write, exclusivity and dynamic dispatch').count()==0
                assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
                live.press('Enter')
                page.get_by_role('heading',name='Swift values and money').wait_for()
                page.get_by_role('button',name='Practice',exact=True).press('Enter')
                page.select_option('#cow-target','copy')
                page.select_option('#cow-prediction','copy')
                page.get_by_role('button',name='Reveal array values').press('Enter')
                assert page.locator('#cow-result').inner_text().startswith('Correct. Original: [1250, 500]. Copy: [1250, 500, 250].')
                assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
                page.reload()
                page.get_by_role('button',name='Demonstrate',exact=True).click()
                assert page.locator('#evidence').input_value()==recorded
                assert page.locator('html').get_attribute('data-theme')==theme
                page.locator('.primary-nav a[href="#home"]').click()
                resume=page.locator('.hero .action-primary')
                assert 'Resume learning' in resume.inner_text() and resume.get_attribute('href')=='#values'
        print('PASS: keyboard skip preserves route/history, live lab search and planned topic, real copy mutation, resume/evidence/theme across reload, eight viewport/theme cases')
        assert not errors,errors
        browser.close();print('PASS: mobile viewport, navigation, role path, quiz feedback, replay, persistence, incident, no page errors')
finally: pass
