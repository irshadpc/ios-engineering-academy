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
        Path('browser-evidence').mkdir(exist_ok=True)
        for width in (320,390,768,1440):
            for theme in ('light','dark'):
                tab=browser.new_page(viewport={'width':width,'height':844},color_scheme=theme,reduced_motion='reduce')
                tab.on('pageerror',lambda e: errors.append(str(e)))
                tab.route('https://academy.test/**',serve)
                tab.goto('https://academy.test/#swift/task')
                tab.get_by_role('heading',name='Task',exact=True).wait_for()
                tab.evaluate('(t)=>document.documentElement.dataset.theme=t',theme)
                tab.evaluate("localStorage.setItem('uea-ios-v1',JSON.stringify({testing:{evidence:'preserve'}}))")
                saved=tab.evaluate("localStorage.getItem('uea-ios-v1')")
                for topic in ('task','main'):
                    tab.goto('https://academy.test/#swift/'+topic)
                    tab.wait_for_function("id=>document.querySelector('#revision-topic')?.value===id",arg=topic)
                    case=tab.locator('[aria-label="Spinner ownership"]')
                    assert case.is_hidden()
                    tab.locator('.revision-options button').first.press('Enter')
                    run=case.locator('button')
                    answer=case.locator('#spin-guess')
                    assert run.is_disabled() and run.bounding_box()['height']>=44
                    answer.select_option('loading')
                    run.press('Enter')
                    assert 'Reconsider.' in case.inner_text() and 'A exits → Blank' in case.inner_text()
                    assert case.locator('.spin-review').is_hidden()
                    run.press('Enter')
                    assert 'B exits → Receipt 42' in case.inner_text()
                    case.locator('#spin-cleanup').select_option('owner')
                    assert run.is_disabled() and case.locator('ol').count()==0
                    answer.select_option('loading')
                    run.press('Enter')
                    assert 'Correct.' in case.inner_text() and 'A exits → Loading' in case.inner_text()
                    run.press('Enter')
                    assert 'B exits → Receipt 42' in case.inner_text()
                    assert tab.evaluate('document.documentElement.scrollWidth<=innerWidth')
                    case.locator('ol').scroll_into_view_if_needed()
                    tab.screenshot(path=f'browser-evidence/spinner-{topic}-{width}-{theme}.png')
                    run.press('Enter')
                    assert answer.evaluate('el=>el===document.activeElement') and run.is_disabled()
                    tab.locator('.revision-detail').get_by_role('button',name='Try again').press('Enter')
                    assert case.is_hidden() and answer.input_value()==''
                tab.goto('https://academy.test/#swift')
                tab.reload()
                tab.get_by_role('heading',name='@MainActor',exact=True).wait_for()
                assert case.is_hidden() and tab.evaluate("localStorage.getItem('uea-ios-v1')")==saved
                tab.close()
        # Before screenshots are captured from the actual PR base checkout, not an inferred mockup.
        baseline=root/'.baseline'/'site'
        Path('browser-evidence').mkdir(exist_ok=True)
        for width in (320,390,768,1440):
            for theme in ('light','dark'):
                flow=browser.new_page(viewport={'width':width,'height':844},color_scheme=theme,reduced_motion='reduce')
                flow.on('pageerror',lambda e: errors.append(str(e)))
                flow.route('https://academy.test/**',serve)
                flow.goto('https://academy.test/#actors')
                book=flow.locator('.runbook')
                book.wait_for()
                flow.evaluate('(t)=>{localStorage.setItem("uea-theme",t);document.documentElement.dataset.theme=t}',theme)
                guess=book.locator('#flow-guess')
                next_step=book.locator('.flow-nav button').nth(1)
                assert next_step.is_disabled() and book.locator('.flow-panel').is_hidden()
                guess.select_option('frozen')
                for _ in range(4):
                    next_step.press('Enter')
                assert 'B selected' in book.inner_text()
                assert book.locator('.flow-panel code').inner_text()=='selected = "B"'
                assert book.locator('details code').first.text_content()=='async'
                flow.reload()
                book.wait_for()
                assert 'Step 4 of 6' in book.inner_text() and guess.input_value()=='frozen'
                book.locator('.flow-panel').evaluate("el=>el.scrollIntoView({block:'start'})")
                flow.screenshot(path=f'browser-evidence/flow-after-{width}-{theme}.png')
                next_step.press('Enter')
                next_step.press('Enter')
                assert 'Keep B' in book.inner_text() and 'Reconsider' in book.inner_text()
                for action,expected in [('stay','Show A'),('cancel','Skip display')]:
                    book.locator('#flow-action').select_option(action)
                    assert next_step.is_disabled()
                    guess.select_option('check')
                    for _ in range(6):
                        next_step.press('Enter')
                    assert expected in book.inner_text() and 'Correct.' in book.inner_text()
                    assert flow.evaluate('document.documentElement.scrollWidth<=innerWidth')
                choice=book.locator('#starts-guess')
                compare=book.get_by_role('button',name='Compare starts')
                trace=book.locator('[aria-label="Before releasing the balance"]')
                evidence_before=flow.evaluate("localStorage.getItem('uea-ios-v1')")
                assert compare.is_disabled() and trace.is_hidden()
                choice.select_option('both')
                choice.focus()
                choice.press('Tab')
                assert compare.evaluate('b=>b===document.activeElement') and compare.bounding_box()['height']>=44
                compare.press('Enter')
                assert 'Reconsider' in book.locator('section [role=status]').inner_text()
                assert 'receipts not called' in trace.inner_text()
                choice.select_option('children')
                assert trace.is_hidden()
                compare.press('Enter')
                flow.reload()
                trace.wait_for()
                assert choice.input_value()=='children' and 'Correct.' in book.locator('section [role=status]').inner_text()
                assert 'receipts can reply 3' in trace.inner_text()
                assert flow.evaluate('document.documentElement.scrollWidth<=innerWidth')
                assert flow.evaluate("localStorage.getItem('uea-ios-v1')")==evidence_before
                trace.scroll_into_view_if_needed()
                flow.screenshot(path=f'browser-evidence/starts-{width}-{theme}.png')
                failure=book.locator('.failure-lab')
                failure.locator(':scope > summary').press('Enter')
                predict=failure.locator('#failure-guess')
                run=failure.locator('button')
                events=failure.locator('ol')
                assert run.is_disabled() and events.is_hidden()
                predict.select_option('keep')
                predict.press('Tab')
                assert run.evaluate('b=>b===document.activeElement') and run.bounding_box()['height']>=44
                run.press('Enter')
                assert 'Reconsider' in failure.inner_text() and 'after the child exits' in events.inner_text()
                assert flow.evaluate('document.documentElement.scrollWidth<=innerWidth')
                failure.locator('#failure-scope').select_option('balance')
                sketch=failure.locator('pre code').inner_text()
                assert sketch.index('await amount') < sketch.index('try await count')
                assert events.is_hidden() and run.is_disabled()
                predict.select_option('cancel')
                run.press('Enter')
                assert 'Reconsider' in failure.inner_text()
                predict.select_option('keep')
                assert events.is_hidden()
                run.press('Enter')
                flow.reload()
                events.wait_for()
                assert failure.locator('#failure-scope').input_value()=='balance'
                assert 'Correct.' in failure.inner_text() and 'without cancellation' in events.inner_text()
                assert 'outer handler shows a refresh error' in events.inner_text()
                failure.locator('div > details > summary').press('Enter')
                assert failure.locator('a[href="#swift/group"]').is_visible()
                assert flow.evaluate('document.documentElement.scrollWidth<=innerWidth')
                events.scroll_into_view_if_needed()
                flow.screenshot(path=f'browser-evidence/await-order-{width}-{theme}.png')
                failure.locator('#failure-scope').select_option('inside')
                assert events.is_hidden() and run.is_disabled()
                predict.select_option('keep')
                run.press('Enter')
                flow.reload()
                events.wait_for()
                assert 'Correct.' in failure.inner_text() and '₹80' in events.inner_text()
                assert flow.evaluate("localStorage.getItem('uea-ios-v1')")==evidence_before
                assert flow.evaluate('document.documentElement.scrollWidth<=innerWidth')
                events.scroll_into_view_if_needed()
                flow.screenshot(path=f'browser-evidence/failure-{width}-{theme}.png')
                book.locator('.flow-nav button').first.press('Enter')
                assert 'Step 5 of 6' in book.inner_text()
                book.get_by_role('button',name='Reset',exact=True).press('Enter')
                assert guess.input_value()=='' and flow.evaluate("localStorage.getItem('ios-actors-walkthrough-v1')===null")
                flow.close()
        def module_screenshots(tab, prefix):
            evidence=Path('browser-evidence')
            evidence.mkdir(exist_ok=True)
            for width in (390,1440):
                tab.set_viewport_size({'width':width,'height':844})
                tab.goto('https://academy.test/#home')
                tab.locator('.home-modules').wait_for()
                for theme in ('light','dark'):
                    tab.evaluate('(t)=>document.documentElement.dataset.theme=t',theme)
                    tab.locator('.home-modules').evaluate('(el)=>window.scrollTo(0,el.getBoundingClientRect().top+scrollY-90)')
                    tab.screenshot(path=str(evidence/f'modules-{prefix}-{width}-{theme}.png'))
        def lesson_screenshots(tab, prefix):
            for width in (390,1440):
                tab.set_viewport_size({'width':width,'height':844})
                tab.goto('https://academy.test/#values/practice')
                tab.get_by_role('button',name='Practice',exact=True).wait_for()
                tab.locator('#cow-title').wait_for()
                for theme in ('light','dark'):
                    tab.evaluate('(t)=>document.documentElement.dataset.theme=t',theme)
                    tab.evaluate('window.scrollTo(0,0)')
                    tab.screenshot(path=f'browser-evidence/lesson-{prefix}-{width}-{theme}.png')
        def resume_screenshots(tab,prefix):
            # Identical synthetic navigation position, independent of learning evidence.
            tab.goto('https://academy.test/#home')
            tab.locator('#resume-title').wait_for()
            tab.evaluate("localStorage.setItem('uea-ios-v1',JSON.stringify({lastLesson:'values',lastSection:'demonstrate'}))")
            tab.reload()
            tab.locator('#resume-title').wait_for()
            for width in (390,1440):
                tab.set_viewport_size({'width':width,'height':844})
                for theme in ('light','dark'):
                    tab.evaluate('(t)=>document.documentElement.dataset.theme=t',theme)
                    tab.evaluate('window.scrollTo(0,0)')
                    tab.screenshot(path=f'browser-evidence/resume-{prefix}-{width}-{theme}.png')
        def identity_screenshots(tab,prefix):
            for width in (390,1440):
                tab.set_viewport_size({'width':width,'height':844})
                tab.goto('https://academy.test/#state/practice')
                host=tab.locator('#interactive')
                host.locator('.lab').wait_for()
                for theme in ('light','dark'):
                    tab.evaluate('(t)=>document.documentElement.dataset.theme=t',theme)
                    if prefix=='after':
                        tab.select_option('#identity-strategy','position')
                        tab.select_option('#identity-operation','insert')
                        tab.select_option('#identity-prediction','T-103')
                        tab.get_by_role('button',name='Apply update').click()
                    host.evaluate('(el)=>window.scrollTo(0,el.getBoundingClientRect().top+scrollY-85)')
                    tab.screenshot(path=f'browser-evidence/identity-{prefix}-{width}-{theme}.png')
                    if prefix=='after':
                        tab.locator('#identity-after-panel').evaluate('(el)=>window.scrollTo(0,el.getBoundingClientRect().top+scrollY-85)')
                        tab.screenshot(path=f'browser-evidence/identity-outcome-{width}-{theme}.png')
                        tab.locator('.identity-lab').get_by_role('button',name='Reset').click()
        def actor_screenshots(tab,prefix):
            for width in (390,1440):
                tab.set_viewport_size({'width':width,'height':844})
                tab.goto('https://academy.test/#actors/practice')
                host=tab.locator('#interactive')
                host.locator('.lab').wait_for()
                for theme in ('light','dark'):
                    tab.evaluate('(t)=>document.documentElement.dataset.theme=t',theme)
                    host.evaluate('(el)=>window.scrollTo(0,el.getBoundingClientRect().top+scrollY-85)')
                    tab.screenshot(path=f'browser-evidence/actor-{prefix}-{width}-{theme}.png')
                    if prefix=='after':
                        tab.select_option('#actor-prediction','negative')
                        tab.get_by_role('button',name='Run schedule').click()
                        tab.locator('#actor-output').evaluate('(el)=>window.scrollTo(0,el.getBoundingClientRect().top+scrollY-85)')
                        tab.screenshot(path=f'browser-evidence/actor-unsafe-{width}-{theme}.png')
                        tab.select_option('#actor-policy','recheck')
                        tab.select_option('#actor-prediction','B')
                        tab.get_by_role('button',name='Run schedule').click()
                        tab.locator('#actor-output').evaluate('(el)=>window.scrollTo(0,el.getBoundingClientRect().top+scrollY-85)')
                        tab.screenshot(path=f'browser-evidence/actor-repaired-{width}-{theme}.png')
                        tab.locator('.actor-lab').get_by_role('button',name='Reset').click()
        def directory_screenshots(tab,prefix):
            for width in (390,1440):
                tab.set_viewport_size({'width':width,'height':844})
                tab.goto('https://academy.test/#playground')
                tab.get_by_role('heading',name='Interactive playground').wait_for()
                for theme in ('light','dark'):
                    tab.evaluate('(t)=>document.documentElement.dataset.theme=t',theme)
                    tab.evaluate('window.scrollTo(0,0)')
                    tab.screenshot(path=f'browser-evidence/directory-{prefix}-{width}-{theme}.png',full_page=True)
        def project_screenshots(tab,prefix):
            for width in (390,1440):
                tab.set_viewport_size({'width':width,'height':844})
                tab.goto('https://academy.test/#projects')
                tab.get_by_role('heading',name='Project studio').wait_for()
                for theme in ('light','dark'):
                    tab.evaluate('(t)=>document.documentElement.dataset.theme=t',theme)
                    tab.evaluate('window.scrollTo(0,0)')
                    tab.screenshot(path=f'browser-evidence/projects-{prefix}-{width}-{theme}.png',full_page=True)
        def defense_screenshots(tab,prefix):
            for width in (390,1440):
                tab.set_viewport_size({'width':width,'height':844})
                tab.goto('https://academy.test/#projects/p4')
                tab.get_by_role('heading',name='P4 · Architecture defense').wait_for()
                for theme in ('light','dark'):
                    tab.evaluate('(t)=>document.documentElement.dataset.theme=t',theme)
                    if prefix=='after':
                        tab.locator('#defense-title').evaluate('(el)=>window.scrollTo(0,el.getBoundingClientRect().top+scrollY-90)')
                    else:
                        tab.locator('#project-evidence-title').evaluate('(el)=>window.scrollTo(0,el.getBoundingClientRect().top+scrollY-90)')
                    tab.screenshot(path=f'browser-evidence/defense-{prefix}-{width}-{theme}.png')
        def review_screenshots(tab,prefix):
            # Synthetic due schedule only; never evidence from a real learner.
            for width in (390,1440):
                tab.set_viewport_size({'width':width,'height':844})
                tab.goto('https://academy.test/#review')
                tab.get_by_role('heading',name='Review queue').wait_for()
                tab.evaluate("""localStorage.setItem('uea-ios-v1',JSON.stringify({values:{review:{stage:1,due:Date.now()-86400000,correct:true}},arc:{review:{stage:0,due:Date.now()-172800000,correct:false}},actors:{review:{stage:2,due:Date.now()+86400000,correct:true}}}))""")
                tab.reload();tab.get_by_role('heading',name='Review queue').wait_for()
                for theme in ('light','dark'):
                    tab.evaluate('(t)=>document.documentElement.dataset.theme=t',theme)
                    tab.evaluate('window.scrollTo(0,0)')
                    tab.screenshot(path=f'browser-evidence/review-{prefix}-{width}-{theme}.png',full_page=True)
        def http_screenshots(tab,prefix):
            for width in (390,1440):
                tab.set_viewport_size({'width':width,'height':844})
                tab.goto('https://academy.test/#http/practice')
                host=tab.locator('#interactive');primary=host.locator('.http-lab');primary.wait_for()
                for theme in ('light','dark'):
                    tab.evaluate('(t)=>document.documentElement.dataset.theme=t',theme)
                    if prefix=='after':
                        tab.select_option('#http-action','new')
                        tab.select_option('#http-prediction','2')
                        primary.get_by_role('button',name='Run recovery',exact=True).click()
                    host.evaluate('(el)=>window.scrollTo(0,el.getBoundingClientRect().top+scrollY-85)')
                    tab.screenshot(path=f'browser-evidence/http-{prefix}-{width}-{theme}.png')
                    if prefix=='after':
                        host.locator('#http-output').evaluate('(el)=>window.scrollTo(0,el.getBoundingClientRect().top+scrollY-85)')
                        tab.screenshot(path=f'browser-evidence/http-trace-{width}-{theme}.png')
                        # Both reset buttons are visible after the original attempt. Do not select by substring.
                        transfer=host.locator('.read-retry-lab')
                        assert primary.get_by_role('button',name='Reset',exact=True).is_visible()
                        assert transfer.get_by_role('button',name='Reset read retry experiment',exact=True).is_visible()
                        tab.select_option('#read-retry-policy','checked')
                        tab.select_option('#read-retry-calls','1')
                        tab.select_option('#read-retry-prediction','taskCancelled')
                        transfer.get_by_role('button',name='Run read retry experiment',exact=True).click()
                        assert transfer.locator('#read-retry-output').is_visible()
                        transfer.screenshot(path=f'browser-evidence/http-read-retry-{width}-{theme}.png')
                        transfer.get_by_role('button',name='Reset read retry experiment',exact=True).click()
                        assert not transfer.locator('#read-retry-output').is_visible()
                        assert primary.locator('#http-output').is_visible() and transfer.is_visible()
                        primary.get_by_role('button',name='Reset',exact=True).click()
                        assert not primary.locator('#http-output').is_visible() and not transfer.is_visible()
        def outbox_screenshots(tab,prefix):
            for width in (390,1440):
                tab.set_viewport_size({'width':width,'height':844})
                tab.goto('https://academy.test/#outbox/practice')
                host=tab.locator('#interactive');host.locator('.lab').wait_for()
                for theme in ('light','dark'):
                    tab.evaluate('(t)=>document.documentElement.dataset.theme=t',theme)
                    if prefix=='after':
                        tab.select_option('#outbox-crash','before-ack')
                        tab.select_option('#outbox-prediction','pending')
                        host.get_by_role('button',name='Crash and recover').click()
                    host.evaluate('(el)=>window.scrollTo(0,el.getBoundingClientRect().top+scrollY-85)')
                    tab.screenshot(path=f'browser-evidence/outbox-{prefix}-{width}-{theme}.png')
                    if prefix=='after':
                        host.locator('#outbox-output').evaluate('(el)=>window.scrollTo(0,el.getBoundingClientRect().top+scrollY-85)')
                        tab.screenshot(path=f'browser-evidence/outbox-trace-{width}-{theme}.png')
                        host.get_by_role('button',name='Reset').click()
        def testing_screenshots(tab,prefix):
            for width in (390,1440):
                tab.set_viewport_size({'width':width,'height':844})
                tab.goto('https://academy.test/#testing/practice')
                host=tab.locator('#interactive');host.locator('.lab').wait_for()
                for theme in ('light','dark'):
                    tab.evaluate('(t)=>document.documentElement.dataset.theme=t',theme)
                    if prefix=='after':
                        tab.select_option('#testing-oracle','freshness')
                        tab.select_option('#testing-prediction','fail')
                        host.get_by_role('button',name='Run test suite').click()
                    host.evaluate('(el)=>window.scrollTo(0,el.getBoundingClientRect().top+scrollY-85)')
                    tab.screenshot(path=f'browser-evidence/testing-{prefix}-{width}-{theme}.png')
                    if prefix=='after':
                        host.locator('#testing-output').evaluate('(el)=>window.scrollTo(0,el.getBoundingClientRect().top+scrollY-85)')
                        tab.screenshot(path=f'browser-evidence/testing-trace-{width}-{theme}.png')
                        host.get_by_role('button',name='Reset').click()
        def frame_screenshots(tab,prefix):
            for width in (390,1440):
                tab.set_viewport_size({'width':width,'height':844})
                tab.goto('https://academy.test/#performance/practice')
                host=tab.locator('#interactive');host.locator('.lab').wait_for()
                for theme in ('light','dark'):
                    tab.evaluate('(t)=>document.documentElement.dataset.theme=t',theme)
                    if prefix=='after':
                        tab.select_option('#frame-hz','120')
                        tab.select_option('#frame-prediction','over')
                        host.get_by_role('button',name='Compare frame budget').click()
                    host.evaluate('(el)=>window.scrollTo(0,el.getBoundingClientRect().top+scrollY-85)')
                    tab.screenshot(path=f'browser-evidence/frame-{prefix}-{width}-{theme}.png')
                    if prefix=='after':
                        host.locator('#frame-output').evaluate('(el)=>window.scrollTo(0,el.getBoundingClientRect().top+scrollY-85)')
                        tab.screenshot(path=f'browser-evidence/frame-result-{width}-{theme}.png')
                        host.locator('.frame-lab').get_by_role('button',name='Reset',exact=True).click()
                        assert host.locator('#frame-output').is_hidden()
        def boundary_screenshots(tab,prefix):
            for width in (390,1440):
                tab.set_viewport_size({'width':width,'height':844})
                tab.goto('https://academy.test/#boundaries/practice')
                host=tab.locator('#interactive');host.locator('.lab').wait_for()
                for theme in ('light','dark'):
                    tab.evaluate('(t)=>document.documentElement.dataset.theme=t',theme)
                    if prefix=='after':
                        tab.select_option('#boundary-wiring','injected')
                        tab.select_option('#boundary-fixture','denied')
                        tab.select_option('#boundary-prediction','denied')
                        host.get_by_role('button',name='Run offline test').click()
                    host.evaluate('(el)=>window.scrollTo(0,el.getBoundingClientRect().top+scrollY-85)')
                    tab.screenshot(path=f'browser-evidence/boundary-{prefix}-{width}-{theme}.png')
                    if prefix=='after':
                        host.locator('#boundary-output').evaluate('(el)=>window.scrollTo(0,el.getBoundingClientRect().top+scrollY-85)')
                        tab.screenshot(path=f'browser-evidence/boundary-result-{width}-{theme}.png')
                        host.get_by_role('button',name='Reset').click()
        def incident_screenshots(tab,prefix):
            for width in (390,1440):
                tab.set_viewport_size({'width':width,'height':844})
                tab.goto('https://academy.test/#incidents')
                tab.get_by_role('heading',name='Incident studio').wait_for()
                for theme in ('light','dark'):
                    tab.evaluate('(t)=>document.documentElement.dataset.theme=t',theme)
                    if prefix=='after':
                        tab.locator('#incident-reset').click()
                    tab.evaluate('window.scrollTo(0,0)')
                    tab.screenshot(path=f'browser-evidence/incident-{prefix}-{width}-{theme}.png')
                    if prefix=='after':
                        tab.locator('[data-stage="0"][data-answer="1"]').click()
                        tab.locator('[data-stage="1"][data-answer="1"]').click()
                        tab.locator('.incident-defense').evaluate('(el)=>window.scrollTo(0,el.getBoundingClientRect().top+scrollY-85)')
                        tab.screenshot(path=f'browser-evidence/incident-defense-{width}-{theme}.png')
        def interview_screenshots(tab,prefix):
            for width in (390,1440):
                tab.set_viewport_size({'width':width,'height':844})
                tab.goto('https://academy.test/#interview'+('/senior/arc' if prefix=='after' else ''))
                tab.get_by_role('heading',name='Interview preparation').wait_for()
                for theme in ('light','dark'):
                    tab.evaluate('(t)=>document.documentElement.dataset.theme=t',theme)
                    tab.evaluate('window.scrollTo(0,0)')
                    tab.screenshot(path=f'browser-evidence/interview-{prefix}-{width}-{theme}.png')
                    if prefix=='after':
                        tab.locator('.interview-question').evaluate('(el)=>window.scrollTo(0,el.getBoundingClientRect().top+scrollY-85)')
                        tab.screenshot(path=f'browser-evidence/interview-question-{width}-{theme}.png')
        if baseline.is_dir():
            before=browser.new_page()
            def serve_before(route):
                from urllib.parse import urlsplit
                path=urlsplit(route.request.url).path.lstrip('/') or 'index.html'
                f=baseline/path
                if f.is_file(): route.fulfill(status=200,body=f.read_bytes(),content_type=mimetypes.guess_type(f.name)[0] or 'application/octet-stream')
                else: route.fulfill(status=404,body='not found')
            before.route('https://academy.test/**',serve_before)
            for size in (390,1440):
                before.set_viewport_size({'width':size,'height':844})
                before.goto('https://academy.test/#actors')
                before.locator('.lesson-reading').first.wait_for()
                before.screenshot(path=f'browser-evidence/flow-before-{size}.png')
            module_screenshots(before,'before')
            for width in (390,1440):
                before.set_viewport_size({'width':width,'height':844})
                before.goto('https://academy.test/#review')
                before.get_by_role('heading',name='Review queue').wait_for()
                before.keyboard.press('Control+k')
                before.locator('#search').fill('copy-on-write')
                for theme in ('light','dark'):
                    before.evaluate('(t)=>document.documentElement.dataset.theme=t',theme)
                    before.screenshot(path=f'browser-evidence/search-before-{width}-{theme}.png')
            lesson_screenshots(before,'before')
            resume_screenshots(before,'before')
            identity_screenshots(before,'before')
            actor_screenshots(before,'before')
            directory_screenshots(before,'before')
            project_screenshots(before,'before')
            defense_screenshots(before,'before')
            review_screenshots(before,'before')
            http_screenshots(before,'before')
            outbox_screenshots(before,'before')
            testing_screenshots(before,'before')
            frame_screenshots(before,'before')
            boundary_screenshots(before,'before')
            incident_screenshots(before,'before')
            interview_screenshots(before,'before')
            before.close()
        module_screenshots(page,'after')
        page.evaluate('window.scrollTo(0,0)')
        # Home regression: exercise new preview and resume in every supported layout.
        for width in (320,390,768,1440):
            page.set_viewport_size({'width':width,'height':844})
            page.goto('https://academy.test/#home')
            page.locator('#resume-title').wait_for()
            for theme in ('light','dark'):
                page.evaluate('(t)=>document.documentElement.dataset.theme=t',theme)
                page.emulate_media(reduced_motion='reduce')
                preview=page.locator('.home-preview')
                assert preview.is_visible()
                assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
                copy=preview.get_by_role('button',name='Only copy',exact=True)
                wrong=preview.get_by_role('button',name='Both',exact=True)
                assert copy.evaluate('(e)=>e.getBoundingClientRect().height>=44')
                # On phone, practice must be reachable before progress and before fixed navigation.
                page.evaluate('window.scrollTo(0, 0)')
                assert page.locator('.home-objective').inner_text()=='Distinguish identity from value semantics'
                if width <= 390:
                    preview_top=preview.bounding_box()['y']
                    progress_top=page.locator('.home-progress').bounding_box()['y']
                    nav_top=page.locator('.primary-nav').bounding_box()['y']
                    assert preview_top < progress_top
                    assert preview.locator('h2').bounding_box()['y'] + preview.locator('h2').bounding_box()['height'] < nav_top, (width,theme,preview_top,nav_top)
                    if width == 390:
                        box=copy.bounding_box()
                        assert box['y']+box['height'] < nav_top, (width,theme,box,nav_top)
                        assert copy.evaluate('(el)=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}')
                elif width == 1440:
                    assert page.locator('.home-modules h2').bounding_box()['y'] < 844

                wrong.focus()
                page.keyboard.press('Tab')
                page.keyboard.press('Shift+Tab')
                assert wrong.evaluate('(e)=>e.matches(":focus-visible")')
                assert copy.evaluate('''e => {
                    const css=getComputedStyle(e);
                    const lum=v=>v.match(/[0-9.]+/g).slice(0,3).map(Number).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);
                    const a=lum(css.color), b=lum(css.backgroundColor);
                    return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5;
                }''')
                page.keyboard.press('Enter')
                assert preview.locator('#home-result').inner_text().startswith('Not quite.')
                assert preview.locator('#home-original').inner_text()=='[1250, 500]'
                assert preview.locator('#home-copy').inner_text()=='[1250, 500, 250]'
                preview.get_by_role('button',name='Reset preview').click()
                assert preview.locator('#home-copy').inner_text()=='[1250, 500]'
                copy.focus()
                page.keyboard.press('Enter')
                assert preview.locator('#home-result').inner_text().startswith('Correct.')
                preview.get_by_role('button',name='Reset preview').click()
                if width in (390,1440):
                    evidence=Path('browser-evidence')
                    evidence.mkdir(exist_ok=True)
                    page.evaluate('window.scrollTo(0, 0)')
                    page.screenshot(path=str(evidence/f'home-{width}-{theme}.png'))
        # Isolated synthetic role/position fixture: no learner evidence is manufactured.
        saved_home_state=page.evaluate("localStorage.getItem('uea-ios-v1')")
        for width in (320,390,768,1440):
            for theme in ('light','dark'):
                page.set_viewport_size({'width':width,'height':844})
                page.evaluate("(t)=>{localStorage.setItem('uea-theme',t);localStorage.setItem('uea-ios-v1',JSON.stringify({role:'architect',lastLesson:'state',lastSection:'practice',values:{evidence:'fixture'},arc:{evidence:'fixture'}}))}",theme)
                page.reload()
                page.locator('#resume-title').wait_for()
                assert page.locator('.home-resume .action-primary').get_attribute('href')=='#state/practice'
                assert 'outside your selected path' in page.locator('.home-resume').inner_text()
                next_path=page.locator('.home-resume a[href="#actors"]')
                assert next_path.is_visible()
                assert '2 of 10 lessons in your selected path' in page.locator('.home-evidence').inner_text()
                assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
                next_path.focus()
                next_path.press('Enter')
                page.wait_for_url('**/#actors')
                page.get_by_role('heading',name='Actor isolation and reentrancy').wait_for()
                # Integration: concept discovery from the role path, followed by resume.
                page.keyboard.press('Control+k')
                page.locator('#search').fill('unowned reference')
                page.locator('#nav .search-group a[href="#arc"]').wait_for()
                page.locator('#search').press('Enter')
                page.wait_for_url('**/#arc')
                page.get_by_role('heading',name='ARC and closure ownership').wait_for()
                page.goto('https://academy.test/#home')
                page.locator('#resume-title').wait_for()
                assert page.locator('.home-resume .action-primary').get_attribute('href')=='#arc'
                assert 'outside your selected path' not in page.locator('.home-resume').inner_text()
                assert '2 of 10 lessons in your selected path' in page.locator('.home-evidence').inner_text()
                assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
                # A recorded in-path lesson still resumes exactly, while an independent next action is available.
                follow=page.locator('.home-resume .home-path-next')
                assert follow.get_attribute('href')=='#actors'
                assert 'Next lesson without recorded evidence' in follow.inner_text()
                assert follow.evaluate('e=>e.getBoundingClientRect().height>=44')
                assert follow.evaluate('''e=>{
                    const lum=v=>v.match(/[0-9.]+/g).slice(0,3).map(Number).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);
                    const b=lum(getComputedStyle(e.closest('.card')).backgroundColor);
                    return [...e.children].every(n=>{const a=lum(getComputedStyle(n).color);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5;});
                }''')
                if width in (390,1440):
                    page.screenshot(path=f'browser-evidence/path-continuation-{width}-{theme}.png')
                follow.focus();page.keyboard.press('Shift+Tab');page.keyboard.press('Tab')
                assert follow.evaluate('e=>e===document.activeElement&&e.matches(":focus-visible")')
                follow.press('Enter')
                page.wait_for_url('**/#actors')
                page.get_by_role('heading',name='Actor isolation and reentrancy').wait_for()
                page.goto('https://academy.test/#home')
                page.locator('#resume-title').wait_for()
                assert page.locator('.home-resume .action-primary').get_attribute('href')=='#actors'
                assert page.locator('.home-path-next').count()==0
                assert page.evaluate("JSON.parse(localStorage.getItem('uea-ios-v1')).arc.evidence")=='fixture'
                assert page.evaluate("JSON.parse(localStorage.getItem('uea-ios-v1')).values.evidence")=='fixture'
                assert '2 of 10 lessons in your selected path' in page.locator('.home-evidence').inner_text()
        page.evaluate("(v)=>{if(v===null)localStorage.removeItem('uea-ios-v1');else localStorage.setItem('uea-ios-v1',v)}",saved_home_state)
        page.reload()
        print('PASS: Home prediction, reset, keyboard, touch targets, reduced motion, both themes, four widths and overflow; role-aware resume and path count')
        page.set_viewport_size({'width':390,'height':844})
        page.goto('https://academy.test/');page.get_by_role('heading',name='iOS Engineering Academy').wait_for()
        page.click('#curriculum-toggle');page.select_option('#role','architect');page.click('#curriculum-close');page.get_by_role('heading',name='Systems Architect path').wait_for()
        page.goto('https://academy.test/#values');page.get_by_role('heading',name='Swift values and money').wait_for()
        page.get_by_role('button',name='Analyze',exact=True).click();assert not page.locator('#feedback').is_visible();page.locator('[data-choice="1"]').click();assert 'Correct' in page.locator('#feedback').inner_text()
        page.get_by_role('button',name='Practice',exact=True).click();page.select_option('#scenario','conflict');page.click('#run');assert 'conflict' in page.locator('#result').inner_text()
        page.get_by_role('button',name='Demonstrate',exact=True).click();page.fill('#evidence','local test attempt');page.click('#record');page.reload();page.get_by_role('button',name='Demonstrate',exact=True).click();page.wait_for_selector('#evidence');assert page.locator('#evidence').input_value()=='local test attempt'
        assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
        page.goto('https://academy.test/#home')
        assert page.locator('#resume-title').inner_text()=='Swift values and money'
        assert '1 of 11' in page.locator('.home-evidence').inner_text()
        page.reload()
        page.locator('#resume-title').wait_for()
        assert '1 of 11' in page.locator('.home-evidence').inner_text()
        page.get_by_role('link',name='Resume lesson',exact=False).click()
        page.get_by_role('heading',name='Swift values and money').wait_for()
        page.goto('https://academy.test/#incidents');page.get_by_role('heading',name='Incident studio').wait_for();page.locator('[data-incident="0"][data-answer="1"]').click();assert 'Correct' in page.locator('#incident-0').inner_text()
        for width in (320,390,768,1440):
            page.set_viewport_size({'width':width,'height':844})
            page.goto('https://academy.test/#playground')
            card=page.locator('article').filter(has=page.get_by_role('heading',name='ARC and closure ownership'))
            assert card.get_by_role('link').get_attribute('href')=='#arc/practice'
            card.get_by_role('link').click()
            page.get_by_role('heading',name='ARC and closure ownership').wait_for()
            lab=page.locator('section[aria-labelledby="arc-lab-title"]')
            lab.wait_for()
            page.goto('https://academy.test/#arc')
            page.locator('.topic-tabs button[aria-pressed=true]').filter(has_text='Understand').wait_for()
            assert not lab.is_visible()
            practice=page.get_by_role('button',name='Practice',exact=True)
            practice.focus(); page.keyboard.press('Enter')
            lab.wait_for()
            result=lab.get_by_role('status')
            reveal=lab.get_by_role('button',name='Reveal outcome')
            transfer=page.locator('.observation-transfer')
            assert not transfer.is_visible()
            assert page.locator('#interactive .lab').count()==1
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
                assert transfer.is_visible()
                assert page.locator('#interactive .lab').count()==1
                assert transfer.locator('.observation-lab.card').is_visible()
                delivery=transfer.get_by_role('button',name='Run delivery experiment')
                delivery.focus();page.keyboard.press('Tab');page.keyboard.press('Shift+Tab')
                assert delivery.evaluate('(el)=>el.matches(":focus-visible")')
                assert delivery.bounding_box()['height']>=44
                assert delivery.evaluate('''e=>{
                    const lum=v=>v.match(/[0-9.]+/g).slice(0,3).map(Number).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);
                    const style=getComputedStyle(e),a=lum(style.color),b=lum(style.backgroundColor);
                    return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5;
                }''')
                transfer.locator('#observation-policy').select_option('active')
                transfer.locator('#observation-prediction').select_option('ignored')
                delivery.press('Enter')
                assert 'Prediction matched' in transfer.locator('#observation-result').inner_text()
                assert 'Received: []' in transfer.locator('#observation-summary').inner_text()
                transfer.locator('#observation-scenario').select_option('restart')
                assert not transfer.locator('#observation-output').is_visible()
                assert transfer.locator('#observation-prediction').input_value()==''
                transfer.locator('#observation-prediction').select_option('ignored')
                delivery.press('Enter')
                assert 'Prediction differed' in transfer.locator('#observation-result').inner_text()
                assert 'Received: [2, 1]' in transfer.locator('#observation-summary').inner_text()
                assert 'freshness violated' in transfer.locator('#observation-summary').inner_text()
                transfer.locator('#observation-policy').select_option('identity')
                transfer.locator('#observation-prediction').select_option('ignored')
                delivery.press('Enter')
                assert 'Received: [2]' in transfer.locator('#observation-summary').inner_text()
                assert 'freshness met' in transfer.locator('#observation-summary').inner_text()
                assert transfer.locator('#observation-trace li').count()==4
                assert transfer.locator('code').inner_text()=='cd swift-labs && swift test --filter ReceiptObservationTests'
                assert transfer.get_by_role('link',name='Open the Swift starter').get_attribute('href').endswith('/swift-labs/Sources/AcademyCore/ReceiptObservation.swift')
                assert transfer.get_by_role('link',name='Inspect the native tests').get_attribute('href').endswith('/swift-labs/Tests/AcademyCoreTests/ReceiptObservationTests.swift')
                assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
                if width in (390,1440):
                    transfer.locator('#observation-output').scroll_into_view_if_needed()
                    page.screenshot(path=f"browser-evidence/arc-transfer-{width}-{'dark' if dark else 'light'}.png")
                lab.get_by_role('button',name='Reset').click()
                assert not transfer.is_visible()
                assert page.locator('#interactive .lab').count()==1
                assert lab.locator('select[name=capture]').input_value()=='strong'
                assert lab.get_by_role('checkbox').is_checked()
                assert lab.locator('select[name=prediction]').input_value()==''
                assert result.inner_text()==''
            page.reload()
            page.get_by_role('button',name='Practice',exact=True).click()
            assert result.inner_text()==''
        print('PASS: ARC lesson and Playground, prediction gate, ownership and subscription transfer, native handoff, reset, keyboard, light/dark and four viewport sizes')
        for width in (320,390,768,1440):
            page.set_viewport_size({'width':width,'height':844})
            page.goto('https://academy.test/#playground')
            card=page.locator('article').filter(has=page.get_by_role('heading',name='Swift values and money',exact=True))
            assert card.get_by_role('link').get_attribute('href')=='#values/practice'
            card.get_by_role('link').click()
            lab=page.locator('section[aria-labelledby="cow-title"]')
            lab.wait_for()
            page.goto('https://academy.test/#values')
            page.locator('.topic-tabs button[aria-pressed=true]').filter(has_text='Understand').wait_for()
            assert not lab.is_visible()
            page.get_by_role('button',name='Practice',exact=True).press('Enter')
            lab.wait_for()
            target=lab.locator('#cow-target')
            prediction=lab.locator('#cow-prediction')
            reveal=lab.get_by_role('button',name='Reveal array values')
            status=lab.get_by_role('status')
            buffer=page.locator('.buffer-transfer')
            assert not buffer.is_visible()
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
                assert buffer.is_visible()
                assert buffer.locator('.buffer-lab.card').is_visible()
                assert not buffer.locator('#buffer-output').is_visible()
                run_buffer=buffer.get_by_role('button',name='Run buffer experiment')
                run_buffer.focus();page.keyboard.press('Tab');page.keyboard.press('Shift+Tab')
                assert run_buffer.evaluate('(el)=>el.matches(":focus-visible")')
                assert run_buffer.bounding_box()['height']>=44
                buffer.locator('#buffer-prediction').select_option('detached')
                run_buffer.press('Enter')
                assert 'Prediction differed' in buffer.locator('#buffer-result').inner_text()
                assert 'S1 · [1250, 500, 250]' in buffer.locator('#buffer-snapshots').inner_text()
                assert 'Snapshot independence: violated' in buffer.locator('#buffer-summary').inner_text()
                buffer.locator('#buffer-policy').select_option('guarded')
                assert not buffer.locator('#buffer-output').is_visible()
                assert buffer.locator('#buffer-prediction').input_value()==''
                buffer.locator('#buffer-prediction').select_option('detached')
                run_buffer.press('Enter')
                assert 'S2 · [1250, 500, 250]' in buffer.locator('#buffer-writer').inner_text()
                assert 'S1 · [1250, 500]' in buffer.locator('#buffer-snapshots').inner_text()
                assert 'identity policy: met' in buffer.locator('#buffer-summary').inner_text()
                buffer.locator('#buffer-owners').select_option('unique')
                buffer.locator('#buffer-prediction').select_option('same')
                run_buffer.press('Enter')
                assert 'S1 · [1250, 500, 250]' in buffer.locator('#buffer-writer').inner_text()
                assert 'No other owners' in buffer.locator('#buffer-snapshots').inner_text()
                buffer.locator('#buffer-owners').select_option('shared')
                buffer.locator('#buffer-operation').select_option('invalid')
                buffer.locator('#buffer-policy').select_option('always')
                buffer.locator('#buffer-prediction').select_option('detached')
                run_buffer.press('Enter')
                assert 'Rejected invalid index' in buffer.locator('#buffer-operation-result').inner_text()
                assert 'identity policy: violated' in buffer.locator('#buffer-summary').inner_text()
                buffer.locator('#buffer-policy').select_option('guarded')
                buffer.locator('#buffer-prediction').select_option('same')
                run_buffer.press('Enter')
                assert 'S1 · [1250, 500]' in buffer.locator('#buffer-writer').inner_text()
                assert 'identity policy: met' in buffer.locator('#buffer-summary').inner_text()
                assert buffer.locator('code').inner_text()=='cd swift-labs && swift test --filter ReceiptBufferTests'
                assert buffer.get_by_role('link',name='Open the Swift starter').get_attribute('href').endswith('/swift-labs/Sources/AcademyCore/ReceiptBuffer.swift')
                assert buffer.get_by_role('link',name='Inspect the native tests').get_attribute('href').endswith('/swift-labs/Tests/AcademyCoreTests/ReceiptBufferTests.swift')
                assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
                assert buffer.locator('.buffer-owners div').first.evaluate('''el=>{
                    const lum=v=>v.match(/[0-9.]+/g).slice(0,3).map(Number).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);
                    const style=getComputedStyle(el),a=lum(style.color),b=lum(style.backgroundColor);
                    return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5;
                }''')
                if width in (390,1440):
                    buffer.locator('#buffer-output').scroll_into_view_if_needed()
                    page.screenshot(path=f'browser-evidence/buffer-transfer-{width}-{theme}.png')
                lab.get_by_role('button',name='Reset').click()
                assert not buffer.is_visible()
                assert not status.inner_text() and not prediction.input_value() and target.input_value()=='copy'
            page.reload()
            page.get_by_role('button',name='Practice',exact=True).click()
            assert not status.inner_text()
        print('PASS: copy-on-write, native buffer transfer, prediction gate, identity and snapshot outcomes, reset, keyboard, both themes and four widths')
        # Reconcile PR #5 and extend the journey: search works from any route.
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
                assert page.evaluate('location.hash')=='#review'
                assert page.evaluate('history.length')==history_length
                assert page.evaluate('document.activeElement.id')=='main'
                assert heading.is_visible()
                page.keyboard.press('Control+k')
                search=page.locator('#search')
                assert search.is_visible() and search.evaluate('(el)=>document.activeElement===el')
                search.fill('not-a-known-topic-xyz')
                assert 'No matching' in page.locator('#search-status').inner_text()
                search.press('Escape')
                assert search.input_value()==''
                search.fill('copy-on-write')
                nav=page.locator('#nav')
                live=nav.get_by_role('link',name='Copy-on-write · Values → Practice')
                assert live.is_visible()
                assert nav.get_by_text('Copy-on-write, exclusivity and dynamic dispatch · planned',exact=True).is_visible()
                assert nav.get_by_role('link',name='Copy-on-write, exclusivity and dynamic dispatch').count()==0
                assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
                if width in (390,1440):
                    page.evaluate('window.scrollTo(0,0)')
                    evidence=Path('browser-evidence')
                    evidence.mkdir(exist_ok=True)
                    page.screenshot(path=str(evidence/f'search-{width}-{theme}.png'))
                search.press('Enter')
                page.wait_for_url('**/#values/practice')
                page.get_by_role('heading',name='Swift values and money').wait_for()
                assert page.get_by_role('button',name='Practice',exact=True).get_attribute('aria-pressed')=='true'
                page.select_option('#cow-target','copy')
                page.select_option('#cow-prediction','copy')
                page.get_by_role('button',name='Reveal array values').press('Enter')
                assert page.locator('#cow-result').inner_text().startswith('Correct. Original: [1250, 500]. Copy: [1250, 500, 250].')
                assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
                page.reload()
                assert page.get_by_role('button',name='Practice',exact=True).get_attribute('aria-pressed')=='true'
                page.get_by_role('button',name='Demonstrate',exact=True).click()
                assert page.locator('#evidence').input_value()==recorded
                assert page.locator('html').get_attribute('data-theme')==theme
                page.keyboard.press('Control+k')
                search.fill('copy on write')
                search.press('Enter')
                page.locator('.topic-tabs button[aria-pressed=true]').filter(has_text='Practice').wait_for()
                page.go_back()
                page.locator('.topic-tabs button[aria-pressed=true]').filter(has_text='Demonstrate').wait_for()
                page.go_back()
                page.locator('.topic-tabs button[aria-pressed=true]').filter(has_text='Practice').wait_for()
                page.go_back()
                heading.wait_for()
                page.locator('.primary-nav a[href="#home"]').click()
                resume=page.locator('.home-resume .action-primary')
                assert 'Resume lesson' in resume.inner_text() and resume.get_attribute('href')=='#values/practice'
                page.goto('https://academy.test/#values')
                assert page.get_by_role('button',name='Understand',exact=True).get_attribute('aria-pressed')=='true'
                # Acronyms match token starts, not interior fragments of unrelated labs.
                page.keyboard.press('Control+k')
                search.fill('arc')
                assert page.locator('#nav .search-group a').filter(has_text='ARC · Ownership model').is_visible()
                assert page.locator('#nav .search-group a').filter(has_text='Stale receipt search').count()==0
                search.fill('url sess')
                assert page.locator('#nav .search-group a').filter(has_text='HTTP recovery · Ambiguous timeout').is_visible()
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                # A term present only in explanatory text must find the authored lesson.
                page.keyboard.press('Control+k')
                search.fill('unowned reference')
                hit=page.locator('#nav .search-group a[href="#arc"]')
                hit.wait_for()
                assert hit.is_visible()
                assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
                if width in (390,1440):
                    page.screenshot(path=f'browser-evidence/concept-search-{width}-{theme}.png')
                search.press('Enter')
                page.wait_for_url('**/#arc')
                page.get_by_role('heading',name='ARC and closure ownership').wait_for()
                assert page.get_by_role('button',name='Understand',exact=True).get_attribute('aria-pressed')=='true'
                # Explicit glossary preview, separate from question and lesson search.
                page.keyboard.press('Control+k')
                search.fill('unowned reference')
                term=page.locator('#nav .search-term').filter(has_text='Unowned reference')
                assert term.count()==1 and term.get_attribute('href')=='#arc/understand'
                assert 'non-owning reference' in term.inner_text()
                assert term.evaluate('''e=>{
                    const lum=v=>v.match(/[0-9.]+/g).slice(0,3).map(Number).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);
                    const surface=e.closest('dialog')?.open?e.closest('dialog'):e.closest('aside');
                    const background=getComputedStyle(surface).backgroundColor;
                    const b=lum(background==='rgba(0, 0, 0, 0)'?getComputedStyle(document.body).backgroundColor:background);
                    return e.getBoundingClientRect().height>=44&&[e.querySelector('strong'),e.querySelector('span'),e.querySelector('small')].every(n=>{
                        const a=lum(getComputedStyle(n).color);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5;
                    });
                }''')
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                term.focus();page.keyboard.press('Tab');page.keyboard.press('Shift+Tab')
                assert term.evaluate('e=>e.matches(":focus-visible")')
                if width in (320,1440):
                    page.screenshot(path=f'browser-evidence/glossary-search-{width}-{theme}.png')
                # The browser may cap session history length or truncate a forward branch.
                # Observe actual pushes and verify the destinations with Back/Forward below.
                page.evaluate('''() => {
                    const original=history.pushState;
                    window.curriculumPushes=[];
                    history.pushState=function(...args){
                        const result=original.apply(this,args);
                        window.curriculumPushes.push(args[2]);
                        return result;
                    };
                }''')
                term.press('Enter');page.wait_for_url('**/#arc/understand')
                page.locator('.topic-tabs button[aria-pressed=true]').filter(has_text='Understand').wait_for()
                assert page.evaluate('window.curriculumPushes')==['#arc/understand']
                assert page.evaluate('document.activeElement.id')=='main'
                assert not page.locator('#curriculum-sheet').is_visible()
                # Reopen immediately after a same-lesson alias; no delayed hashchange may dismiss it.
                page.keyboard.press('Control+k');search.fill('cow')
                alias=page.locator('#nav .search-term').filter(has_text='Copy-on-write')
                assert alias.is_visible() and alias.get_attribute('href')=='#values/practice'
                if width<=390: assert page.locator('#curriculum-sheet').is_visible()
                first_result=page.locator('#nav .search-group a').first
                search.press('ArrowDown')
                assert first_result.evaluate('e=>e===document.activeElement')
                first_result.press('ArrowUp')
                assert search.evaluate('e=>e===document.activeElement')
                search.press('ArrowDown')
                # Traverse all preceding matches rather than assuming glossary ranking.
                for result in page.locator('#nav .search-group a').all():
                    assert result.evaluate('e=>e===document.activeElement')
                    if result.get_attribute('href')=='#values/practice' and 'search-term' in (result.get_attribute('class') or ''):
                        break
                    result.press('ArrowDown')
                assert alias.evaluate('e=>e===document.activeElement')
                alias.press('Enter');page.wait_for_url('**/#values/practice')
                assert page.evaluate('window.curriculumPushes')==['#arc/understand','#values/practice']
                assert page.evaluate('document.activeElement.id')=='main'
                assert not page.locator('#curriculum-sheet').is_visible()
                page.locator('.topic-tabs button[aria-pressed=true]').filter(has_text='Practice').wait_for()
                assert page.locator('#cow-target').is_visible()
                page.go_back();page.wait_for_url('**/#arc/understand')
                page.get_by_role('heading',name='ARC and closure ownership').wait_for()
                page.go_forward();page.locator('#cow-target').wait_for()
                page.reload();page.locator('#cow-target').wait_for()
                assert page.evaluate("JSON.parse(localStorage.getItem('uea-ios-v1')).values.evidence")==recorded
        print('PASS: keyboard search/empty state, direct practice/reload/back, planned results, glossary exact/alias/contrast/focus, saved evidence/theme, eight viewport/theme cases')
        # Module cards prioritize actual authored lessons, evidence and a meaningful preview.
        for width in (320,390,768,1440):
            for theme in ('light','dark'):
                page.set_viewport_size({'width':width,'height':844})
                page.goto('https://academy.test/#home')
                page.locator('.home-modules').wait_for()
                page.evaluate('(t)=>document.documentElement.dataset.theme=t',theme)
                page.emulate_media(reduced_motion='reduce')
                first=page.locator('article.home-module').filter(has=page.get_by_role('heading',name='First principles & tooling'))
                assert first.locator('progress').get_attribute('value')=='1'
                assert first.locator('progress').get_attribute('max')=='1'
                steps=first.locator('.mechanism-steps')
                assert steps.locator('ol').is_hidden()
                steps.locator('summary').press('Enter')
                assert steps.locator('ol').is_visible()
                assert first.locator('.module-mechanism ol li').all_inner_texts()==['Original amount: 1250','Copy: 1250','Change copy: 1500','Original still 1250']
                assert first.locator('.module-lessons a').count()==1
                assert 'Evidence saved' in first.locator('.module-lessons a').inner_text()
                assert first.locator('.module-lessons a').get_attribute('href')=='#values'
                roadmap=first.locator('.module-roadmap summary')
                assert roadmap.inner_text()=='3 planned topics'
                assert not first.locator('.module-roadmap li').first.is_visible()
                roadmap.focus();page.keyboard.press('Tab');page.keyboard.press('Shift+Tab')
                assert roadmap.evaluate('(e)=>e.matches(":focus-visible") && getComputedStyle(e).outlineWidth=="3px"')
                roadmap.press('Enter')
                assert first.locator('.module-roadmap li').count()==3 and first.locator('.module-roadmap li').first.is_visible()
                assert first.locator('.module-roadmap a').count()==0
                assert roadmap.evaluate('(e)=>e.getBoundingClientRect().height>=44')
                assert first.locator('.module-lab-link').inner_text().startswith('Copy-on-write · Values → Practice')
                assert page.locator('article.home-module').filter(has=page.get_by_role('heading',name='Concurrency & responsiveness')).locator('.module-lab-link').inner_text().startswith('Actor reentrancy · Suspension schedule')
                assert first.locator('.module-lab-link').evaluate('(e)=>e.getBoundingClientRect().height>=44')
                assert first.locator('.module-lab-link').evaluate('''e=>{
                    const lum=v=>v.match(/[0-9.]+/g).slice(0,3).map(Number).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);
                    const a=lum(getComputedStyle(e).color),b=lum(getComputedStyle(e.closest('figure')).backgroundColor);
                    return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5;
                }''')
                assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
                # Both published experiments expose real Practice links; planned roadmap remains inert.
                architecture=page.locator('article.home-module').filter(has=page.get_by_role('heading',name='Architecture & systems design'))
                assert architecture.locator('.module-lab-link').count()==1
                assert architecture.locator('.module-lab-link').get_attribute('href')=='#boundaries/practice'
                assert architecture.locator('.module-lab-link').inner_text().startswith('Dependency injection · Offline fixture test')
                security=page.locator('article.home-module').filter(has=page.get_by_role('heading',name='Security & privacy'))
                security_link=security.locator('.module-lab-link')
                assert security_link.count()==1
                assert security_link.get_attribute('href')=='#security/practice'
                assert security_link.inner_text().startswith('Keychain · Lock-state and authorization')
                assert security_link.evaluate('(e)=>e.getBoundingClientRect().height>=44')
                assert security.locator('.module-roadmap a').count()==0
                security_link.focus();page.keyboard.press('Tab');page.keyboard.press('Shift+Tab')
                assert security_link.evaluate('e=>e.matches(":focus-visible")')
                security_link.press('Enter');page.wait_for_url('**/#security/practice')
                page.locator('.security-lab').wait_for()
                assert page.locator('#security-output').is_hidden()
                assert page.locator('#security-result').is_visible()
                page.reload();page.locator('.security-lab').wait_for()
                assert page.locator('.topic-tabs button[aria-pressed=true]').filter(has_text='Practice').is_visible()
                page.locator('.primary-nav a[href="#home"]').click()
                page.locator('.home-modules').wait_for()
                first.locator('.module-lab-link').press('Enter')
                page.wait_for_url('**/#values/practice')
                assert page.get_by_role('button',name='Practice',exact=True).get_attribute('aria-pressed')=='true'
                page.reload()
                page.get_by_role('button',name='Demonstrate',exact=True).click()
                assert page.locator('#evidence').input_value()=='local test attempt'
                page.locator('.primary-nav a[href="#home"]').click()
                assert first.locator('progress').get_attribute('value')=='1'
        print('PASS: authored module cards, preview, roadmap disclosure, direct practice, contrast, focus, persistence, eight viewport/theme cases')
        # Search is a bounded native modal on phone; the underlying route and scroll remain intact.
        for width in (320,390,768,1440):
            for theme in ('light','dark'):
                page.set_viewport_size({'width':width,'height':844})
                page.goto('https://academy.test/#values')
                page.get_by_role('heading',name='Swift values and money').wait_for()
                page.locator('.topic-tabs button[aria-pressed=true]').filter(has_text='Understand').wait_for()
                page.evaluate('(t)=>document.documentElement.dataset.theme=t',theme)
                page.emulate_media(reduced_motion='reduce')
                search=page.locator('#search'); sheet=page.locator('#curriculum-sheet')
                toggle=page.locator('#curriculum-toggle'); main=page.locator('#main')
                history=page.evaluate('history.length')
                page.evaluate('window.scrollTo(0,300)')
                scroll=page.evaluate('scrollY')
                # CSS media matching can precede delivery of resize/change events.
                # Wait for the actual DOM placement, then assert the same invariants.
                parent='#curriculum-sheet-content' if width<=390 else '#curriculum'
                page.locator(parent+' #search').wait_for(state='attached')
                assert page.locator('#search').count()==1
                page.evaluate('window.__testSearchNode=document.querySelector("#search")')
                if width<=390:
                    assert not sheet.is_visible() and toggle.is_visible() and not page.locator('#curriculum').is_visible()
                    assert toggle.evaluate('(e)=>{let r=e.getBoundingClientRect();return r.width>=44 && r.height>=44 && r.right<=innerWidth}')
                    box=toggle.bounding_box()
                    assert box['y']>=0 and box['y']+box['height']<=844
                    assert toggle.evaluate('(e)=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}')
                    page.mouse.click(box['x']+box['width']/2,box['y']+box['height']/2)
                    assert sheet.evaluate('(e)=>e.matches(":modal")')
                    assert toggle.get_attribute('aria-expanded')=='true'
                    assert search.evaluate('(e)=>e===document.activeElement')
                    for control in (toggle,page.locator('#curriculum-close')):
                        assert control.evaluate('''e=>{
                            const lum=v=>v.match(/[0-9.]+/g).slice(0,3).map(Number).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);
                            const style=getComputedStyle(e),a=lum(style.color),b=lum(style.backgroundColor);
                            return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5;
                        }''')
                    assert sheet.evaluate('(e)=>{let r=e.getBoundingClientRect();return r.top>=0&&r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight}')
                    assert page.evaluate('scrollY')==scroll, (width,theme,scroll,page.evaluate('scrollY'))
                    page.mouse.move(2,800);page.mouse.wheel(0,220)
                    assert page.evaluate('scrollY')==scroll
                    # Inert background cannot take programmatic focus during the modal.
                    main.evaluate('(e)=>e.focus({preventScroll:true})')
                    assert sheet.evaluate('(e)=>e.contains(document.activeElement)')
                    search.fill('arc')
                    assert page.locator('#nav .search-group a').count()>0
                    for _ in range(10):
                        page.keyboard.press('Tab')
                        assert page.evaluate('document.activeElement===document.body || document.querySelector("#curriculum-sheet").contains(document.activeElement)')
                    page.locator('#curriculum-close').click()
                    assert not sheet.is_visible() and toggle.get_attribute('aria-expanded')=='false'
                    assert toggle.evaluate('(e)=>e===document.activeElement')
                    assert page.evaluate('scrollY')==scroll, (width,theme,scroll,page.evaluate('scrollY'))
                    toggle.click()
                    assert search.input_value()=='arc'
                    search.press('Escape');assert search.input_value()=='' and sheet.is_visible()
                    search.press('Escape');assert not sheet.is_visible()
                else:
                    assert not toggle.is_visible() and page.locator('#curriculum').is_visible() and not sheet.is_visible()
                    assert page.locator('#curriculum #search').count()==1
                assert page.evaluate('location.hash')=='#values' and page.evaluate('history.length')==history
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                page.keyboard.press('Control+k');search.fill('copy-on-write')
                assert page.locator('#search').count()==1
                if width<=390:
                    assert sheet.is_visible()
                    page.set_viewport_size({'width':768,'height':844})
                    page.locator('#curriculum #search').wait_for()
                    assert not sheet.is_visible() and search.input_value()=='copy-on-write'
                    assert search.evaluate('(e)=>document.activeElement===e')
                    assert page.evaluate('window.__testSearchNode===document.querySelector("#search")')
                    page.set_viewport_size({'width':width,'height':844})
                    toggle.wait_for();assert not sheet.is_visible()
                    page.wait_for_function('document.querySelector("#curriculum-sheet #search")!==null')
                    page.keyboard.press('Control+k')
                    assert search.input_value()=='copy-on-write' and sheet.is_visible()
                    assert page.evaluate('window.__testSearchNode===document.querySelector("#search")')
                link=page.locator('#nav .search-group a').first
                link.wait_for();assert link.get_attribute('href')=='#values/practice'
                assert search.evaluate('(e)=>document.activeElement===e')
                print('Modal navigation case:',width,theme,page.url,search.input_value(),link.get_attribute('href'),flush=True)
                search.press('Enter');page.wait_for_url('**/#values/practice')
                # Hash URL updates before the asynchronous hashchange render; wait for the actual selected panel.
                sheet.wait_for(state='hidden')
                page.locator('.topic-tabs button[aria-pressed=true]').filter(has_text='Practice').wait_for()
                assert not sheet.is_visible() and page.get_by_role('button',name='Practice',exact=True).get_attribute('aria-pressed')=='true'
                assert main.evaluate('(e)=>e===document.activeElement')
                page.get_by_role('button',name='Demonstrate',exact=True).click()
                assert page.locator('#evidence').input_value()=='local test attempt'
        print('PASS: compact header, native mobile modal, focus containment/return, scroll and query preservation, resize, direct navigation and evidence across eight viewport/theme cases')
        # Focused lesson: retain real labs/quiz, split on wide screens, stack in reading order on phone.
        for width in (320,390,768,1440):
            for theme in ('light','dark'):
                page.set_viewport_size({'width':width,'height':844})
                page.goto('https://academy.test/#values/practice')
                # Reload also exercises the persisted deep-link contract.
                page.reload()
                grid=page.locator('.practice-grid');grid.wait_for()
                page.evaluate('(t)=>document.documentElement.dataset.theme=t',theme)
                page.emulate_media(reduced_motion='reduce')
                tabs=page.locator('.topic-tabs');assert tabs.get_by_role('button',name='Practice',exact=True).get_attribute('aria-pressed')=='true'
                assert page.locator('.lesson-meta').inner_text().startswith('Lesson 1 of 11')
                example=grid.locator('.practice-example');lab=grid.locator('.practice-labs');coding=grid.locator('.practice-coding')
                assert example.locator('pre').inner_text().startswith('var a = [1250, 500]')
                a=example.bounding_box();b=lab.bounding_box();c=coding.bounding_box()
                if width==1440:
                    assert a['x']+a['width']<=b['x'] and abs(a['y']-b['y'])<3 and b['y']<500, (a,b)
                    assert c['x']==a['x'] and c['y']>=a['y']+a['height']
                else:
                    assert a['y']+a['height']<=b['y'] and b['y']+b['height']<=c['y'],(a,b,c)
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                assert tabs.get_by_role('button',name='Practice',exact=True).evaluate('''e=>{
                    const lum=v=>v.match(/[0-9.]+/g).slice(0,3).map(Number).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);
                    const s=getComputedStyle(e),a=lum(s.color),b=lum(s.backgroundColor);
                    return e.getBoundingClientRect().height>=44&&(Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5;
                }''')
                # A code block can be entered with keyboard and retains horizontal scrolling locally.
                code=example.locator('pre');code.focus();assert code.evaluate('(e)=>e===document.activeElement && e.tabIndex==0')
                page.select_option('#cow-target','copy');page.select_option('#cow-prediction','copy');page.get_by_role('button',name='Reveal array values').press('Enter')
                result=page.locator('#cow-result');assert result.inner_text().startswith('Correct.')
                step=page.get_by_role('navigation',name='Navigate lesson sections')
                assert step.locator('.topic-position').inner_text()=='Section 2 of 4'
                step.get_by_role('button',name='Analyze →').press('Enter')
                analyze=tabs.get_by_role('button',name='Analyze',exact=True)
                assert analyze.evaluate('(e)=>e===document.activeElement') and analyze.get_attribute('aria-pressed')=='true'
                assert not grid.is_visible() and page.locator('.analysis-grid').is_visible()
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                reading=page.locator('.analysis-reading').bounding_box();check=page.locator('.analysis-check').bounding_box()
                assert (reading['x']+reading['width']<=check['x'] if width==1440 else reading['y']+reading['height']<=check['y'])
                page.locator('[data-choice="1"]').click();assert page.locator('#feedback').inner_text().startswith('Correct.')
                step.get_by_role('button',name='← Practice').press('Enter')
                assert tabs.get_by_role('button',name='Practice',exact=True).evaluate('(e)=>e===document.activeElement')
                assert result.inner_text().startswith('Correct.')
                tabs.get_by_role('button',name='Analyze',exact=True).press('Enter');assert page.locator('#feedback').inner_text().startswith('Correct.')
                step.get_by_role('button',name='Demonstrate →').press('Enter')
                assert page.locator('#evidence').input_value()=='local test attempt'
                assert step.locator('.topic-position').inner_text()=='Section 4 of 4'
                footer=page.get_by_role('navigation',name='Navigate lessons')
                assert footer.get_by_role('link',name='Next lesson → ARC and closure ownership').get_attribute('href')=='#arc'
                footer.get_by_role('link',name='Next lesson → ARC and closure ownership').click()
                page.get_by_role('heading',name='ARC and closure ownership').wait_for()
                assert footer.get_by_role('link',name='← Previous lesson Swift values and money').get_attribute('href')=='#values'
                footer.get_by_role('link',name='← Previous lesson Swift values and money').click()
                page.get_by_role('heading',name='Swift values and money').wait_for()
                assert tabs.get_by_role('button',name='Understand',exact=True).get_attribute('aria-pressed')=='true'
        # Section links, browser history and resume are navigation state, not completion.
        for width in (320,390,768,1440):
            for theme in ('light','dark'):
                page.set_viewport_size({'width':width,'height':844})
                page.goto('https://academy.test/#values/practice')
                page.reload()
                tabs=page.locator('.topic-tabs')
                tabs.locator('button[aria-pressed=true]').filter(has_text='Practice').wait_for()
                page.evaluate("(t)=>{localStorage.setItem('uea-theme',t);document.documentElement.dataset.theme=t}",theme)
                page.emulate_media(reduced_motion='reduce')
                original=page.evaluate("JSON.parse(localStorage.getItem('uea-ios-v1')).values.evidence")
                page.select_option('#cow-prediction','copy')
                page.get_by_role('button',name='Reveal array values').press('Enter')
                assert page.locator('#cow-result').inner_text().startswith('Correct.')
                start=page.evaluate('history.length')
                tabs.get_by_role('button',name='Practice',exact=True).click()
                assert page.evaluate('history.length')==start
                tabs.get_by_role('button',name='Analyze',exact=True).press('Enter')
                assert page.evaluate('location.hash')=='#values/analyze'
                page.locator('[data-choice="1"]').click()
                tabs.get_by_role('button',name='Demonstrate',exact=True).press('Enter')
                assert page.evaluate('location.hash')=='#values/demonstrate'
                page.locator('#evidence').fill('unsaved draft')
                page.go_back()
                tabs.locator('button[aria-pressed=true]').filter(has_text='Analyze').wait_for()
                assert page.locator('#feedback').inner_text().startswith('Correct.')
                page.go_back()
                tabs.locator('button[aria-pressed=true]').filter(has_text='Practice').wait_for()
                assert page.locator('#cow-result').inner_text().startswith('Correct.')
                page.go_forward()
                tabs.locator('button[aria-pressed=true]').filter(has_text='Analyze').wait_for()
                page.go_forward()
                tabs.locator('button[aria-pressed=true]').filter(has_text='Demonstrate').wait_for()
                assert page.locator('#evidence').input_value()=='unsaved draft'
                assert page.evaluate("JSON.parse(localStorage.getItem('uea-ios-v1')).values.evidence")==original
                page.reload()
                tabs.locator('button[aria-pressed=true]').filter(has_text='Demonstrate').wait_for()
                assert page.locator('#evidence').input_value()==original
                page.locator('.primary-nav a[href="#home"]').click()
                resume=page.locator('.home-resume .action-primary')
                resume.wait_for()
                assert resume.get_attribute('href')=='#values/demonstrate'
                assert page.locator('.home-objective').inner_text()=='Demonstrate · Section 4 of 4'
                assert '1 of 11' in page.locator('.home-evidence').inner_text()
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                page.reload()
                resume.wait_for()
                resume.press('Enter')
                tabs.locator('button[aria-pressed=true]').filter(has_text='Demonstrate').wait_for()
                assert page.locator('#evidence').input_value()==original
                page.goto('https://academy.test/#values/understand')
                tabs.locator('button[aria-pressed=true]').filter(has_text='Understand').wait_for()
        print('PASS: section links, reload and resume, direct aliases, Back/Forward preserving mounted work, evidence separated, eight viewport/theme cases')
        # Real identity practice: wrong association, loss and preservation are distinct.
        page.set_viewport_size({'width':1440,'height':844})
        page.locator('#curriculum #role').wait_for()
        page.locator('#role').select_option('senior')
        for width in (320,390,768,1440):
            for theme in ('light','dark'):
                page.set_viewport_size({'width':width,'height':844})
                page.goto('https://academy.test/#playground')
                card=page.locator('article').filter(has=page.get_by_role('heading',name='SwiftUI state, identity and rendering'))
                link=card.get_by_role('link',name='Open identity lab')
                link.wait_for()
                assert link.get_attribute('href')=='#state/practice'
                link.press('Enter')
                lab=page.locator('.identity-lab');lab.wait_for()
                page.evaluate("(t)=>{localStorage.setItem('uea-theme',t);document.documentElement.dataset.theme=t}",theme)
                page.emulate_media(reduced_motion='reduce')
                previous=page.evaluate("JSON.parse(localStorage.getItem('uea-ios-v1')).values.evidence")
                assert page.locator('.topic-tabs button[aria-pressed=true]').inner_text()=='Practice'
                strategy=lab.locator('#identity-strategy');operation=lab.locator('#identity-operation')
                prediction=lab.locator('#identity-prediction');after=lab.locator('#identity-after-panel')
                result=lab.get_by_role('status');run=lab.get_by_role('button',name='Apply update');reset=lab.get_by_role('button',name='Reset')
                run.press('Enter')
                assert not after.is_visible() and not prediction.evaluate('(e)=>e.validity.valid')
                assert lab.locator('#identity-before li').count()==2
                assert run.evaluate('e=>e.getBoundingClientRect().height>=44')
                run.focus();page.keyboard.press('Tab');page.keyboard.press('Shift+Tab')
                assert run.evaluate('e=>e.matches(":focus-visible")')
                assert run.evaluate('''e=>{
                    const lum=v=>v.match(/[0-9.]+/g).slice(0,3).map(Number).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);
                    const s=getComputedStyle(e),a=lum(s.color),b=lum(s.backgroundColor);
                    return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5;
                }''')
                for update,wrong in [('reverse','T-102'),('insert','T-103')]:
                    for mode,owner in [('stable','T-101'),('position',wrong),('fresh','none')]:
                        operation.select_option(update);strategy.select_option(mode)
                        assert not after.is_visible() and prediction.input_value()==''
                        prediction.select_option(owner)
                        run.press('Enter')
                        assert result.inner_text().startswith('Correct.')
                        rows=after.locator('li')
                        assert rows.count()==(2 if update=='reverse' else 3)
                        actual=[r for r in rows.all_inner_texts() if 'Draft note' in r]
                        assert len(actual)==(0 if owner=='none' else 1)
                        if actual: assert owner in actual[0]
                        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                        reset.press('Enter')
                        assert strategy.input_value()=='stable' and operation.input_value()=='reverse'
                        assert prediction.input_value()=='' and not after.is_visible()
                prediction.select_option('T-102');run.press('Enter')
                assert result.inner_text().startswith('Not quite.')
                page.get_by_role('button',name='Analyze',exact=True).click()
                page.go_back();lab.wait_for()
                assert result.inner_text().startswith('Not quite.')
                assert page.evaluate("JSON.parse(localStorage.getItem('uea-ios-v1')).values.evidence")==previous
                assert not page.evaluate("Boolean(JSON.parse(localStorage.getItem('uea-ios-v1')).state?.evidence)")
                page.reload();lab.wait_for();assert not after.is_visible()
                page.keyboard.press('Control+k')
                page.locator('#search').fill('swiftui reorder')
                page.locator('#nav .search-group a[href="#state/practice"]').wait_for()
                page.locator('#search').press('Enter');lab.wait_for()
                assert page.locator('.topic-tabs button[aria-pressed=true]').inner_text()=='Practice'
                page.locator('.primary-nav a[href="#home"]').click()
                identity_card=page.locator('article.home-module').filter(has=page.get_by_role('heading',name='iOS platform & interface'))
                assert identity_card.locator('.module-lab-link').get_attribute('href')=='#state/practice'
        print('PASS: SwiftUI row identity, six outcomes, wrong prediction, reset, keyboard, search/module/playground, history without fake evidence, eight viewport/theme cases')
        # Actor reentrancy: eight deterministic schedules, no evidence fabricated.
        for width in (320,390,768,1440):
            for theme in ('light','dark'):
                page.set_viewport_size({'width':width,'height':844})
                page.goto('https://academy.test/#playground')
                card=page.locator('article').filter(has=page.get_by_role('heading',name='Actor isolation and reentrancy'))
                link=card.get_by_role('link',name='Open actor lab')
                link.wait_for()
                assert link.get_attribute('href')=='#actors/practice'
                link.press('Enter')
                lab=page.locator('.actor-lab');lab.wait_for()
                page.evaluate("(t)=>{localStorage.setItem('uea-theme',t);document.documentElement.dataset.theme=t}",theme)
                page.emulate_media(reduced_motion='reduce')
                previous=page.evaluate("JSON.parse(localStorage.getItem('uea-ios-v1')).values.evidence")
                assert page.locator('.topic-tabs button[aria-pressed=true]').inner_text()=='Practice'
                scenario=lab.locator('#actor-scenario');policy=lab.locator('#actor-policy');order=lab.locator('#actor-order')
                prediction=lab.locator('#actor-prediction');output=lab.locator('#actor-output')
                result=lab.get_by_role('status');run=lab.get_by_role('button',name='Run schedule');reset=lab.get_by_role('button',name='Reset')
                run.press('Enter')
                assert not output.is_visible() and not prediction.evaluate('(e)=>e.validity.valid')
                assert run.evaluate('e=>e.getBoundingClientRect().height>=44')
                run.focus();page.keyboard.press('Tab');page.keyboard.press('Shift+Tab')
                assert run.evaluate('e=>e.matches(":focus-visible")')
                assert run.evaluate('''e=>{
                    const lum=v=>v.match(/[0-9.]+/g).slice(0,3).map(Number).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);
                    const s=getComputedStyle(e),a=lum(s.color),b=lum(s.backgroundColor);
                    return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5;
                }''')
                for case in ('compete','fit'):
                    for first in ('A','B'):
                        for mode in ('stale','recheck'):
                            scenario.select_option(case);policy.select_option(mode);order.select_option(first)
                            assert not output.is_visible() and prediction.input_value()==''
                            expected='both' if case=='fit' else ('negative' if mode=='stale' else first)
                            final=10 if case=='fit' else (-40 if mode=='stale' else (40 if first=='A' else 20))
                            prediction.select_option(expected);run.press('Enter')
                            assert result.inner_text().startswith('Correct.')
                            assert lab.locator('#actor-balance').inner_text()==str(final)
                            assert lab.locator('#actor-invariant').inner_text()==('Invariant broken' if final<0 else 'Invariant holds')
                            turns=lab.locator('#actor-trace li strong').all_inner_texts()
                            assert turns[:2]==['A · Check → suspend','B · Check → suspend']
                            assert turns[2].startswith(first+' · Resume')
                            assert turns[3].startswith(('B' if first=='A' else 'A')+' · Resume')
                            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                            reset.press('Enter')
                            assert scenario.input_value()=='compete' and policy.input_value()=='stale' and order.input_value()=='B'
                            assert prediction.input_value()=='' and not output.is_visible()
                transfer=page.locator('.cancellation-lab')
                assert not transfer.is_visible()
                prediction.select_option('A');run.press('Enter')
                assert result.inner_text().startswith('Not quite.') and transfer.is_visible()
                cpolicy=transfer.locator('#cancellation-policy');ctiming=transfer.locator('#cancellation-timing')
                cpred=transfer.locator('#cancellation-prediction');cout=transfer.locator('#cancellation-output')
                crun=transfer.get_by_role('button',name='Run cancellation experiment')
                cresult=transfer.get_by_role('status');cbalance=transfer.locator('#cancellation-balance')
                crun.press('Enter');assert not cout.is_visible()
                cpred.select_option('cancelled');crun.press('Enter')
                assert cresult.inner_text().startswith('Prediction differed.') and cbalance.inner_text()=='20'
                cpolicy.select_option('commit-check')
                assert not cout.is_visible() and cpred.input_value()==''
                cpred.select_option('cancelled');crun.press('Enter')
                assert cresult.inner_text().startswith('Prediction matched.') and cbalance.inner_text()=='100'
                assert 'Cancellation observed' in transfer.locator('#cancellation-trace').inner_text()
                ctiming.select_option('after');cpred.select_option('committed');crun.press('Enter')
                assert cbalance.inner_text()=='20' and 'not rollback' in cresult.inner_text()
                assert 'Cancellation requested after debit' in transfer.locator('#cancellation-trace').inner_text()
                assert transfer.get_by_role('link',name='Open the Swift starter').get_attribute('href').endswith('/ApprovalBudget.swift')
                assert 'swift test --filter ApprovalBudgetTests' in transfer.locator('pre').inner_text()
                assert crun.evaluate('e=>e.getBoundingClientRect().height>=44')
                crun.focus();page.keyboard.press('Tab');page.keyboard.press('Shift+Tab')
                assert crun.evaluate('e=>e.matches(":focus-visible")')
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                transfer.get_by_role('button',name='Reset cancellation experiment').press('Enter')
                assert not cout.is_visible() and cpred.input_value()==''
                page.get_by_role('button',name='Analyze',exact=True).click()
                page.go_back();lab.wait_for();assert result.inner_text().startswith('Not quite.')
                assert page.evaluate("JSON.parse(localStorage.getItem('uea-ios-v1')).values.evidence")==previous
                assert not page.evaluate("Boolean(JSON.parse(localStorage.getItem('uea-ios-v1')).actors?.evidence)")
                page.reload();lab.wait_for();assert not output.is_visible()
                page.keyboard.press('Control+k')
                page.locator('#search').fill('actor suspension')
                page.locator('#nav .search-group a[href="#actors/practice"]').wait_for()
                page.locator('#search').press('Enter');lab.wait_for()
                assert page.locator('.topic-tabs button[aria-pressed=true]').inner_text()=='Practice'
                page.locator('.primary-nav a[href="#home"]').click()
                actor_card=page.locator('article.home-module').filter(has=page.get_by_role('heading',name='Concurrency & responsiveness'))
                assert actor_card.locator('.module-lab-link').get_attribute('href')=='#actors/practice'
        print('PASS: actor reentrancy, eight schedules, incorrect prediction, reset, keyboard, contrast, search/module/playground, history/evidence, eight viewport/theme cases')
        for width in (320,390,768,1440):
            for theme in ('light','dark'):
                page.set_viewport_size({'width':width,'height':844})
                page.goto('https://academy.test/#http/practice')
                lab=page.locator('.http-lab');lab.wait_for()
                page.evaluate("(t)=>{localStorage.setItem('uea-theme',t);document.documentElement.dataset.theme=t}",theme)
                page.emulate_media(reduced_motion='reduce')
                prev=page.evaluate("JSON.parse(localStorage.getItem('uea-ios-v1')).values.evidence")
                prev_http=page.evaluate("JSON.parse(localStorage.getItem('uea-ios-v1')).http?.evidence??null")
                run=lab.get_by_role('button',name='Run recovery');reset=lab.get_by_role('button',name='Reset')
                outcome=lab.locator('#http-output');result=lab.get_by_role('status')
                window=lab.locator('#http-window');contract=lab.locator('#http-contract');action=lab.locator('#http-action');prediction=lab.locator('#http-prediction')
                run.press('Enter')
                assert not outcome.is_visible() and not prediction.evaluate('e=>e.validity.valid')
                run.focus();page.keyboard.press('Tab');page.keyboard.press('Shift+Tab')
                assert run.evaluate('e=>e.matches(":focus-visible")')
                assert run.evaluate("""e=>{
                    const lum=v=>v.match(/[0-9.]+/g).slice(0,3).map(Number).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);
                    const s=getComputedStyle(e),a=lum(s.color),b=lum(s.backgroundColor);
                    return e.getBoundingClientRect().height>=44&&(Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5;
                }""")
                for failure in ('before','after'):
                    for policy in ('enforced','unsupported'):
                        for recovery in ('lookup','same','new'):
                            window.select_option(failure);contract.select_option(policy);action.select_option(recovery)
                            assert not outcome.is_visible() and prediction.input_value()==''
                            assert lab.locator('.http-observation span').inner_text()=='Transport timeout · No receipt'
                            expected=(1 if failure=='after' else 0) if recovery=='lookup' else (1 if failure=='before' or (recovery=='same' and policy=='enforced') else 2)
                            prediction.select_option(str(expected));run.press('Enter')
                            assert result.inner_text().startswith('Correct.')
                            assert lab.locator('#http-effects').inner_text()==str(expected)
                            assert lab.locator('#http-trace li').count()==5
                            assert 'Transport timeout' in lab.locator('#http-trace li').nth(2).inner_text()
                            assert lab.locator('#http-invariant').inner_text()==('Duplicate effect: invariant broken' if expected==2 else 'No duplicate effect in this model')
                            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                            reset.press('Enter')
                            assert window.input_value()=='after' and contract.input_value()=='enforced' and action.input_value()=='lookup'
                            assert prediction.input_value()=='' and not outcome.is_visible()
                retry=page.locator('.read-retry-lab');deadline=page.locator('.deadline-lab')
                assert not retry.is_visible() and not deadline.is_visible()
                prediction.select_option('0');run.press('Enter')
                assert result.inner_text().startswith('Not quite.') and retry.is_visible()
                rs=retry.locator('#read-retry-scenario');rp=retry.locator('#read-retry-policy')
                rc=retry.locator('#read-retry-calls');rr=retry.locator('#read-retry-prediction')
                rout=retry.locator('#read-retry-output');rresult=retry.get_by_role('status')
                rrun=retry.get_by_role('button',name='Run read retry experiment')
                rrun.press('Enter');assert not rout.is_visible() and not deadline.is_visible()
                rc.select_option('1');rr.select_option('taskCancelled');rrun.press('Enter')
                assert rresult.inner_text().startswith('Prediction differed.')
                assert 'GETs: 2' in retry.locator('#read-retry-counts').inner_text()
                rp.select_option('checked');assert not rout.is_visible() and rc.input_value()=='' and rr.input_value()==''
                rc.select_option('1');rr.select_option('taskCancelled');rrun.press('Enter')
                assert rresult.inner_text().startswith('Prediction matched.')
                assert 'GETs: 1 · Waits: 1' in retry.locator('#read-retry-counts').inner_text()
                rs.select_option('second');rc.select_option('2');rr.select_option('taskCancelled');rrun.press('Enter')
                assert rresult.inner_text().startswith('Prediction matched.') and 'GETs: 2' in retry.locator('#read-retry-counts').inner_text()
                assert 'Task cancellation observed' in retry.locator('#read-retry-trace').inner_text()
                assert retry.get_by_role('link',name='Open Swift starter').get_attribute('href').endswith('/RetryingBalanceTransport.swift')
                assert 'swift test --filter RetryingBalanceTransportTests' in retry.locator('pre').inner_text()
                assert rrun.evaluate('e=>e.getBoundingClientRect().height>=44')
                rrun.focus();page.keyboard.press('Tab');page.keyboard.press('Shift+Tab')
                assert rrun.evaluate('e=>e.matches(":focus-visible")')
                # Retain the document-wide regression gate and report the actual offending boxes.
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), page.evaluate('''() => ({width:innerWidth,scroll:document.documentElement.scrollWidth,offenders:[...document.querySelectorAll('main *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).slice(0,12).map(e=>[e.tagName,e.id,e.className,Math.round(e.getBoundingClientRect().right)])})''')
                assert retry.evaluate('''e=>{const b=e.getBoundingClientRect();return [...e.querySelectorAll('select,button,pre')].every(c=>{const r=c.getBoundingClientRect();return r.left>=b.left-1&&r.right<=b.right+1&&r.width>0;});}''')
                assert rrun.evaluate('''e=>{
                    const lum=v=>v.match(/[0-9.]+/g).slice(0,3).map(Number).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);
                    const s=getComputedStyle(e),a=lum(s.color),b=lum(s.backgroundColor);
                    return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5;
                }''')
                if width in (320,1440):
                    retry.screenshot(path=f'browser-evidence/read-retry-{width}-{theme}.png')
                assert deadline.is_visible()
                dp=deadline.locator('#deadline-policy');db=deadline.locator('#deadline-budget')
                dpred=deadline.locator('#deadline-prediction');dout=deadline.locator('#deadline-output')
                drun=deadline.get_by_role('button',name='Run deadline experiment',exact=True)
                dresult=deadline.get_by_role('status')
                drun.press('Enter');assert not dout.is_visible()
                dpred.select_option('on-time');drun.press('Enter')
                assert dresult.inner_text().startswith('Prediction differed.') and '850 ms' in deadline.locator('#deadline-counts').inner_text()
                dp.select_option('absolute');assert not dout.is_visible() and dpred.input_value()==''
                dpred.select_option('expire');drun.press('Enter')
                assert dresult.inner_text().startswith('Prediction matched.') and '650 ms' in deadline.locator('#deadline-counts').inner_text()
                db.select_option('550');dpred.select_option('skip');drun.press('Enter')
                assert dresult.inner_text().startswith('Prediction matched.') and 'GETs: 1' in deadline.locator('#deadline-counts').inner_text()
                db.select_option('900');dpred.select_option('on-time');drun.press('Enter')
                assert dresult.inner_text().startswith('Prediction matched.') and '850 ms' in deadline.locator('#deadline-counts').inner_text()
                assert drun.evaluate('e=>e.getBoundingClientRect().height>=44')
                drun.focus();page.keyboard.press('Tab');page.keyboard.press('Shift+Tab')
                assert drun.evaluate('e=>e.matches(":focus-visible")')
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                if width in (320,1440):
                    deadline.screenshot(path=f'browser-evidence/deadline-{width}-{theme}.png')
                deadline.get_by_role('button',name='Reset deadline experiment',exact=True).press('Enter')
                assert not dout.is_visible() and rout.is_visible()
                retry.get_by_role('button',name='Reset read retry experiment').press('Enter')
                assert not rout.is_visible() and not deadline.is_visible() and rc.input_value()=='' and rr.input_value()==''
                page.get_by_role('button',name='Analyze',exact=True).click()
                page.go_back();lab.wait_for();assert result.inner_text().startswith('Not quite.')
                assert page.evaluate("JSON.parse(localStorage.getItem('uea-ios-v1')).values.evidence")==prev
                assert page.evaluate("JSON.parse(localStorage.getItem('uea-ios-v1')).http?.evidence??null")==prev_http
                page.reload();lab.wait_for();assert not outcome.is_visible()
                page.keyboard.press('Control+k')
                page.locator('#search').fill('ambiguous timeout')
                page.locator('#nav .search-group a[href="#http/practice"]').wait_for()
                page.locator('#search').press('Enter');lab.wait_for()
                assert page.locator('.topic-tabs button[aria-pressed=true]').inner_text()=='Practice'
        print('PASS: HTTP timeout, twelve recovery cases, prediction/reset, keyboard, touch/contrast, search/history/evidence, eight viewport/theme cases')
        for width in (320,390,768,1440):
            for theme in ('light','dark'):
                page.set_viewport_size({'width':width,'height':844})
                page.goto('https://academy.test/#outbox/practice')
                lab=page.locator('.outbox-lab');lab.wait_for()
                page.evaluate("(t)=>{localStorage.setItem('uea-theme',t);document.documentElement.dataset.theme=t}",theme)
                page.emulate_media(reduced_motion='reduce')
                prev=page.evaluate("JSON.parse(localStorage.getItem('uea-ios-v1')).values.evidence")
                prev_outbox=page.evaluate("JSON.parse(localStorage.getItem('uea-ios-v1')).outbox?.evidence??null")
                run=lab.get_by_role('button',name='Crash and recover');reset=lab.get_by_role('button',name='Reset')
                output=lab.locator('#outbox-output');result=lab.get_by_role('status')
                storage=lab.locator('#outbox-storage');crash=lab.locator('#outbox-crash');prediction=lab.locator('#outbox-prediction')
                run.press('Enter')
                assert not output.is_visible() and not prediction.evaluate('e=>e.validity.valid')
                run.focus();page.keyboard.press('Tab');page.keyboard.press('Shift+Tab')
                assert run.evaluate('e=>e.matches(":focus-visible")')
                assert run.evaluate("""e=>{
                    const lum=v=>v.match(/[0-9.]+/g).slice(0,3).map(Number).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);
                    const s=getComputedStyle(e),a=lum(s.color),b=lum(s.backgroundColor);
                    return e.getBoundingClientRect().height>=44&&(Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5;
                }""")
                for policy in ('durable','volatile'):
                    for window in ('before-save','before-send','before-ack','after-ack'):
                        storage.select_option(policy);crash.select_option(window)
                        assert not output.is_visible() and prediction.input_value()==''
                        expected='confirmed' if window=='after-ack' else ('missing' if window=='before-save' or policy=='volatile' else 'pending')
                        effects=1 if window in ('before-ack','after-ack') or expected=='pending' else 0
                        prediction.select_option(expected);run.press('Enter')
                        assert result.inner_text().startswith('Correct.')
                        assert lab.locator('#outbox-restart').inner_text()==expected
                        assert lab.locator('#outbox-effects').inner_text()==f'Server effects for A: {effects}'
                        assert lab.locator('#outbox-final').inner_text()==('After recovery: confirmed' if expected=='pending' else f'After recovery: {expected}')
                        assert lab.locator('#outbox-pending').inner_text()=='Still pending: B-91'
                        assert lab.locator('#outbox-trace li').filter(has_text='Process terminates').count()==1
                        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                        reset.press('Enter')
                        assert storage.input_value()=='durable' and crash.input_value()=='before-ack'
                        assert prediction.input_value()=='' and not output.is_visible()
                prediction.select_option('missing');run.press('Enter')
                assert result.inner_text().startswith('Not quite.')
                page.get_by_role('button',name='Analyze',exact=True).click()
                page.go_back();lab.wait_for();assert result.inner_text().startswith('Not quite.')
                assert page.evaluate("JSON.parse(localStorage.getItem('uea-ios-v1')).values.evidence")==prev
                assert page.evaluate("JSON.parse(localStorage.getItem('uea-ios-v1')).outbox?.evidence??null")==prev_outbox
                page.reload();lab.wait_for();assert not output.is_visible()
                page.keyboard.press('Control+k')
                page.locator('#search').fill('outbox crash recovery')
                page.locator('#nav .search-group a[href="#outbox/practice"]').wait_for()
                page.locator('#search').press('Enter');lab.wait_for()
                assert page.locator('.topic-tabs button[aria-pressed=true]').inner_text()=='Practice'
        print('PASS: outbox crash recovery, eight schedules, prediction/reset, keyboard, touch/contrast, search/history/evidence, eight viewport/theme cases')
        for width in (320,390,768,1440):
            for theme in ('light','dark'):
                page.set_viewport_size({'width':width,'height':844})
                page.goto('https://academy.test/#testing/practice')
                lab=page.locator('.testing-lab');lab.wait_for()
                page.evaluate("(t)=>{localStorage.setItem('uea-theme',t);document.documentElement.dataset.theme=t}",theme)
                page.emulate_media(reduced_motion='reduce')
                previous=page.evaluate("JSON.parse(localStorage.getItem('uea-ios-v1')).testing?.evidence??null")
                run=lab.get_by_role('button',name='Run test suite');reset=lab.get_by_role('button',name='Reset')
                output=lab.locator('#testing-output');result=lab.get_by_role('status')
                policy=lab.locator('#testing-policy');schedule=lab.locator('#testing-schedule');oracle=lab.locator('#testing-oracle');prediction=lab.locator('#testing-prediction')
                run.press('Enter')
                assert not output.is_visible() and not prediction.evaluate('e=>e.validity.valid')
                run.focus();page.keyboard.press('Tab');page.keyboard.press('Shift+Tab')
                assert run.evaluate('e=>e.matches(":focus-visible")')
                assert run.evaluate("""e=>{
                    const lum=v=>v.match(/[0-9.]+/g).slice(0,3).map(Number).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);
                    const s=getComputedStyle(e),a=lum(s.color),b=lum(s.backgroundColor);
                    return e.getBoundingClientRect().height>=44&&(Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5;
                }""")
                for implementation in ('unguarded','generation'):
                    for order in ('forward','reverse','both'):
                        for assertion in ('nonempty','latest','freshness'):
                            policy.select_option(implementation);schedule.select_option(order);oracle.select_option(assertion)
                            assert not output.is_visible() and prediction.input_value()==''
                            failed=implementation=='unguarded' and (assertion=='freshness' or (order!='forward' and assertion=='latest'))
                            prediction.select_option('fail' if failed else 'pass');run.press('Enter')
                            assert result.inner_text().startswith('Correct.')
                            assert ('Suite fails.' if failed else 'Suite passes.') in result.inner_text()
                            cards=lab.locator('.testing-case')
                            orders=['forward','reverse'] if order=='both' else [order]
                            assert cards.count()==len(orders)
                            for n,case in enumerate(orders):
                                stale=implementation=='unguarded'
                                wrong_final=stale and case=='reverse'
                                case_fails=stale and (assertion=='freshness' or (wrong_final and assertion=='latest'))
                                observed=cards.nth(n).locator('.testing-observation').inner_text()
                                expected=('FAIL' if case_fails else 'PASS')+' · Final '+('A (differs)' if wrong_final else 'B (matches)')+' · Stale publication: '+('yes' if stale else 'no')+' · Freshness '+('violated' if stale else 'met')
                                assert observed==expected
                                assert cards.nth(n).locator('li').count()==4
                            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                            reset.press('Enter')
                            assert policy.input_value()=='unguarded' and schedule.input_value()=='both' and oracle.input_value()=='nonempty'
                            assert prediction.input_value()=='' and not output.is_visible()
                schedule.select_option('forward');oracle.select_option('latest')
                prediction.select_option('fail');run.press('Enter')
                assert result.inner_text().startswith('Not quite.') and 'final-only assertion misses the broken contract' in result.inner_text()
                oracle.select_option('freshness')
                assert not output.is_visible() and prediction.input_value()==''
                prediction.select_option('fail');run.press('Enter')
                assert result.inner_text().startswith('Correct.') and 'Suite fails.' in result.inner_text()
                assert 'even if final B is correct' in result.inner_text()
                reset.press('Enter')
                prediction.select_option('fail');run.press('Enter')
                assert result.inner_text().startswith('Not quite.') and 'misses the broken contract' in result.inner_text()
                page.get_by_role('button',name='Analyze',exact=True).click()
                page.go_back();lab.wait_for();assert result.inner_text().startswith('Not quite.')
                assert page.evaluate("JSON.parse(localStorage.getItem('uea-ios-v1')).testing?.evidence??null")==previous
                page.reload();lab.wait_for();assert not output.is_visible()
                page.keyboard.press('Control+k')
                page.locator('#search').fill('mutation testing completion order')
                page.locator('#nav .search-group a[href="#testing/practice"]').wait_for()
                page.locator('#search').press('Enter');lab.wait_for()
                assert page.locator('.topic-tabs button[aria-pressed=true]').inner_text()=='Practice'
        print('PASS: deterministic testing, eighteen schedule/assertion cases, prediction/reset, keyboard, touch/contrast, search/history/evidence, eight viewport/theme cases')
        for width in (320,390,768,1440):
            for theme in ('light','dark'):
                page.set_viewport_size({'width':width,'height':844})
                page.goto('https://academy.test/#performance/practice')
                lab=page.locator('.frame-lab');lab.wait_for()
                page.evaluate("(t)=>{localStorage.setItem('uea-theme',t);document.documentElement.dataset.theme=t}",theme)
                page.emulate_media(reduced_motion='reduce')
                previous=page.evaluate("JSON.parse(localStorage.getItem('uea-ios-v1')).performance?.evidence??null")
                run=lab.get_by_role('button',name='Compare frame budget');reset=lab.get_by_role('button',name='Reset')
                output=lab.locator('#frame-output');result=lab.get_by_role('status')
                hz=lab.locator('#frame-hz');app=lab.locator('#frame-app');other=lab.locator('#frame-other');prediction=lab.locator('#frame-prediction')
                run.press('Enter')
                assert not output.is_visible() and not prediction.evaluate('e=>e.validity.valid')
                run.focus();page.keyboard.press('Tab');page.keyboard.press('Shift+Tab')
                assert run.evaluate('e=>e.matches(":focus-visible")')
                assert run.evaluate("""e=>{
                    const lum=v=>v.match(/[0-9.]+/g).slice(0,3).map(Number).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);
                    const s=getComputedStyle(e),a=lum(s.color),b=lum(s.backgroundColor);
                    return e.getBoundingClientRect().height>=44&&(Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5;
                }""")
                for rate,a,b in [(60,12,3),(120,12,3),(60,12,5),(60,0,0),(120,8.3,0),(120,8.4,0),(120,100,100)]:
                    hz.select_option(str(rate));app.fill(str(a));other.fill(str(b))
                    assert not output.is_visible() and prediction.input_value()==''
                    total=a+b;interval=1000/rate;over=total>interval
                    prediction.select_option('over' if over else 'fits');run.press('Enter')
                    assert result.inner_text().startswith('Correct.')
                    assert lab.locator('#frame-total').inner_text()==f'{total:.2f} ms'
                    assert lab.locator('#frame-budget').inner_text()==f'{interval:.2f} ms'
                    assert lab.locator('#frame-margin-label').inner_text()==('Over by' if over else 'Nominal slack')
                    assert lab.locator('#frame-margin').inner_text()==f'{abs(interval-total):.2f} ms'
                    assert lab.locator('.frame-limit').evaluate('e=>Math.abs(parseFloat(e.style.width)-'+str(100*interval/max(interval,total))+')<0.01')
                    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                    reset.press('Enter')
                    assert hz.input_value()=='60' and app.input_value()=='12' and other.input_value()=='3'
                    assert prediction.input_value()=='' and not output.is_visible()
                for invalid in ('','-1','101'):
                    app.fill(invalid);prediction.select_option('fits');run.press('Enter')
                    assert not output.is_visible() and not app.evaluate('e=>e.validity.valid')
                reset.press('Enter');prediction.select_option('over');run.press('Enter')
                assert result.inner_text().startswith('Not quite.')
                trace=page.locator('.frame-trace-lab')
                trace_out=trace.locator('#trace-output');trace_status=trace.get_by_role('status')
                trace_rate=trace.locator('#trace-hz');trace_pred=trace.locator('#trace-prediction')
                trace_run=trace.get_by_role('button',name='Compare trace samples')
                trace_reset=trace.get_by_role('button',name='Reset trace')
                threshold=trace.locator('#trace-threshold')
                assert not trace_out.is_visible() and trace_status.is_visible()
                for path in ('docs/FRAME_TRACE.md','swift-labs/Sources/AcademyCore/FrameTrace.swift','swift-labs/Tests/AcademyCoreTests/FrameTraceTests.swift'):
                    assert not trace.locator(f'a[href$="{path}"]').is_visible()
                assert threshold.is_visible() and threshold.inner_text()=='Compare each sample with 16.67 ms (1000 ÷ 60).'
                assert trace_rate.get_attribute('aria-describedby')=='trace-threshold'
                assert trace_pred.get_attribute('aria-describedby')=='trace-threshold'
                trace_run.press('Enter');assert not trace_out.is_visible()
                trace_pred.select_option('same');trace_run.press('Enter')
                assert trace_status.inner_text().startswith('Prediction differed.')
                cards=trace.locator('.frame-trace-card')
                assert cards.count()==2
                assert cards.nth(0).locator('.frame-trace-summary').inner_text()=='Mean 12.0 ms · Max 12 ms · 0 of 6 above'
                assert cards.nth(1).locator('.frame-trace-summary').inner_text()=='Mean 12.0 ms · Max 32 ms · 1 of 6 above'
                assert cards.nth(1).locator('li').last.inner_text()=='32 ms · Above interval'
                trace_run.press('Enter');assert cards.count()==2
                trace_rate.select_option('120');assert trace_pred.input_value()=='' and not trace_out.is_visible()
                assert threshold.inner_text()=='Compare each sample with 8.33 ms (1000 ÷ 120).'
                trace_pred.select_option('steady');trace_run.press('Enter')
                assert trace_status.inner_text().startswith('Prediction matched.')
                assert cards.nth(0).locator('.frame-trace-summary').inner_text()=='Mean 12.0 ms · Max 12 ms · 6 of 6 above'
                assert cards.nth(1).locator('.frame-trace-summary').inner_text()=='Mean 12.0 ms · Max 32 ms · 1 of 6 above'
                assert trace.locator('a[href="#performance/demonstrate"]').is_visible()
                for path in ('docs/FRAME_TRACE.md','swift-labs/Sources/AcademyCore/FrameTrace.swift','swift-labs/Tests/AcademyCoreTests/FrameTraceTests.swift'):
                    assert trace.locator(f'a[href$="{path}"]').is_visible()
                assert trace.locator('a[href*="/solutions/"]').count()==0
                trace_run.focus();page.keyboard.press('Tab');page.keyboard.press('Shift+Tab')
                assert trace_run.evaluate('e=>e.matches(":focus-visible")')
                assert trace.locator('select,button').evaluate_all('''els=>els.every(e=>{
                    const lum=v=>v.match(/[0-9.]+/g).slice(0,3).map(Number).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);
                    const a=lum(getComputedStyle(e).color),b=lum(getComputedStyle(e).backgroundColor);
                    return e.getBoundingClientRect().height>=44&&(Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5;
                })''')
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                if width in (320,1440):
                    trace.locator('#trace-interval').scroll_into_view_if_needed()
                    page.screenshot(path=f'browser-evidence/frame-trace-{width}-{theme}.png')
                trace_reset.press('Enter')
                assert not trace_out.is_visible() and trace_pred.input_value()=='' and trace_rate.input_value()=='60'
                assert threshold.inner_text()=='Compare each sample with 16.67 ms (1000 ÷ 60).'
                # Independent forms: resetting either does not clear the other experiment.
                assert output.is_visible() and result.inner_text().startswith('Not quite.')
                trace_pred.select_option('burst');trace_run.press('Enter')
                reset.press('Enter')
                assert not output.is_visible() and trace_out.is_visible()
                assert trace_status.inner_text().startswith('Prediction matched.')
                prediction.select_option('over');run.press('Enter')
                assert result.inner_text().startswith('Not quite.')
                page.get_by_role('button',name='Analyze',exact=True).click()
                page.go_back();lab.wait_for();assert result.inner_text().startswith('Not quite.')
                assert page.evaluate("JSON.parse(localStorage.getItem('uea-ios-v1')).performance?.evidence??null")==previous
                page.reload();lab.wait_for();assert not output.is_visible()
                page.keyboard.press('Control+k')
                page.locator('#search').fill('nominal slack frame budget')
                page.locator('#nav .search-group a[href="#performance/practice"]').wait_for()
                page.locator('#search').press('Enter');lab.wait_for()
                assert page.locator('.topic-tabs button[aria-pressed=true]').inner_text()=='Practice'
        print('PASS: frame budget seven workloads, invalid inputs, prediction/reset, keyboard, touch/contrast, search/history/evidence, eight viewport/theme cases')
        # Performance evidence decision is separate from earned/recorded lesson evidence.
        for width in (320,390,768,1440):
            for theme in ('light','dark'):
                page.set_viewport_size({'width':width,'height':844})
                page.goto('https://academy.test/#performance/demonstrate')
                panel=page.locator('.performance-evidence');panel.wait_for()
                page.evaluate("(t)=>{localStorage.setItem('uea-theme',t);document.documentElement.dataset.theme=t}",theme)
                page.emulate_media(reduced_motion='reduce')
                previous=page.evaluate("JSON.parse(localStorage.getItem('uea-ios-v1')).performance?.evidence??null")
                pair=panel.locator('#evidence-case');decision=panel.locator('#evidence-prediction')
                run=panel.get_by_role('button',name='Inspect evidence');reset=panel.get_by_role('button',name='Reset comparison')
                output=panel.locator('#performance-evidence-output');status=panel.get_by_role('status')
                run.press('Enter');assert not output.is_visible() and not decision.evaluate('e=>e.validity.valid')
                decision.select_option('rerun');run.press('Enter');assert status.inner_text().startswith('Reconsider.')
                decision.select_option('confirm-regression');assert not output.is_visible()
                run.press('Enter');assert status.inner_text().startswith('Decision matches.')
                for key,choice,expected in [('duration','rerun','Capture length'),('workload','rerun','Workload'),('improvement','no-trigger','Listed controls match')]:
                    pair.select_option(key);assert decision.input_value()=='' and not output.is_visible()
                    decision.select_option(choice);run.press('Enter');assert status.inner_text().startswith('Decision matches.')
                    assert expected in panel.locator('#performance-evidence-detail').inner_text()
                assert panel.locator('.performance-capture').count()==2
                run.focus();page.keyboard.press('Tab');page.keyboard.press('Shift+Tab')
                assert run.evaluate('e=>e.matches(":focus-visible")')
                assert panel.locator('select,button').evaluate_all("""els=>els.every(e=>{
                    const lum=v=>v.match(/[0-9.]+/g).slice(0,3).map(Number).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);
                    const a=lum(getComputedStyle(e).color),b=lum(getComputedStyle(e).backgroundColor);
                    return e.getBoundingClientRect().height>=44&&(Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5;
                })""")
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                if width in (320,1440):
                    panel.locator('#performance-pair').scroll_into_view_if_needed()
                    page.screenshot(path=f'browser-evidence/performance-evidence-{width}-{theme}.png')
                page.get_by_role('button',name='Practice',exact=True).click()
                page.go_back();panel.wait_for();assert output.is_visible()
                assert page.evaluate("JSON.parse(localStorage.getItem('uea-ios-v1')).performance?.evidence??null")==previous
                reset.press('Enter');assert not output.is_visible() and pair.input_value()=='regression'
                page.reload();panel.wait_for();assert not output.is_visible()
                assert page.locator('#evidence').input_value()==(previous or '')
        print('PASS: performance trace controls, wrong decision/retry, threshold, history, contrast, no automatic evidence, eight viewport/theme cases')
        for width in (320,390,768,1440):
            for theme in ('light','dark'):
                page.set_viewport_size({'width':width,'height':844})
                page.goto('https://academy.test/#boundaries/practice')
                lab=page.locator('.boundary-lab');lab.wait_for()
                page.evaluate("(t)=>{localStorage.setItem('uea-theme',t);document.documentElement.dataset.theme=t}",theme)
                page.emulate_media(reduced_motion='reduce')
                previous=page.evaluate("JSON.parse(localStorage.getItem('uea-ios-v1')).boundaries?.evidence??null")
                run=lab.get_by_role('button',name='Run offline test');reset=lab.get_by_role('button',name='Reset')
                output=lab.locator('#boundary-output');result=lab.get_by_role('status')
                wiring=lab.locator('#boundary-wiring');fixture=lab.locator('#boundary-fixture');prediction=lab.locator('#boundary-prediction')
                run.press('Enter')
                assert not output.is_visible() and not prediction.evaluate('e=>e.validity.valid')
                run.focus();page.keyboard.press('Tab');page.keyboard.press('Shift+Tab')
                assert run.evaluate('e=>e.matches(":focus-visible")')
                assert run.evaluate("""e=>{
                    const lum=v=>v.match(/[0-9.]+/g).slice(0,3).map(Number).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);
                    const s=getComputedStyle(e),a=lum(s.color),b=lum(s.backgroundColor);
                    return e.getBoundingClientRect().height>=44&&(Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5;
                }""")
                for policy in ('concrete','injected'):
                    for scenario in ('success','denied','timeout'):
                        wiring.select_option(policy);fixture.select_option(scenario)
                        assert not output.is_visible() and prediction.input_value()==''
                        expected='blocked' if policy=='concrete' else ('balance' if scenario=='success' else scenario)
                        prediction.select_option(expected);run.press('Enter')
                        assert result.inner_text().startswith('Correct.')
                        observed={'blocked':'Blocked · no test result','balance':'Balance · 12500 minor units','denied':'Error · authorization denied','timeout':'Error · transport timeout'}
                        assert lab.locator('#boundary-observation').inner_text()==observed[expected]
                        assert lab.locator('#boundary-fixture-status').inner_text()==('Fixture exercised · no network required' if policy=='injected' else 'Fixture not exercised · no network called')
                        steps=lab.locator('#boundary-trace li')
                        assert steps.count()==4
                        assert ('Composition root' if policy=='injected' else 'Concrete transport') in steps.nth(2).inner_text()
                        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                        reset.press('Enter')
                        assert wiring.input_value()=='concrete' and fixture.input_value()=='success'
                        assert prediction.input_value()=='' and not output.is_visible()
                prediction.select_option('balance');run.press('Enter')
                assert result.inner_text().startswith('Not quite.')
                page.get_by_role('button',name='Analyze',exact=True).click()
                page.go_back();lab.wait_for();assert result.inner_text().startswith('Not quite.')
                assert page.evaluate("JSON.parse(localStorage.getItem('uea-ios-v1')).boundaries?.evidence??null")==previous
                page.reload();lab.wait_for();assert not output.is_visible()
                page.keyboard.press('Control+k')
                page.locator('#search').fill('composition root offline fixture test')
                page.locator('#nav .search-group a[href="#boundaries/practice"]').wait_for()
                page.locator('#search').press('Enter');lab.wait_for()
                assert page.locator('.topic-tabs button[aria-pressed=true]').inner_text()=='Practice'
        print('PASS: boundary injection six fixture cases, prediction/reset, keyboard, touch/contrast, search/history/evidence, eight viewport/theme cases')
        for width in (320,390,768,1440):
            for theme in ('light','dark'):
                page.set_viewport_size({'width':width,'height':844})
                page.goto('https://academy.test/#interview')
                page.get_by_role('link',name='Practice a production incident').click()
                studio=page.locator('.incident-studio');studio.wait_for()
                page.evaluate("(t)=>{localStorage.setItem('uea-theme',t);document.documentElement.dataset.theme=t}",theme)
                page.emulate_media(reduced_motion='reduce')
                previous=page.evaluate("localStorage.getItem('uea-ios-v1')")
                case_ids=['double-debit','receipt-memory','stale-balance']
                assert studio.locator('.incident-picker a').count()==4
                for cid,answer in zip(case_ids,(1,0,2)):
                    link=studio.locator(f'a[href="#incidents/{cid}"]')
                    link.focus();page.keyboard.press('Tab');page.keyboard.press('Shift+Tab')
                    assert link.evaluate('e=>e.matches(":focus-visible")')
                    link.press('Enter');page.wait_for_url('**/#incidents/'+cid)
                    studio.locator(f'a[aria-current="page"][href="#incidents/{cid}"]').wait_for()
                    assert page.locator('.primary-nav a[href="#interview"][aria-current="page"]').count()==1
                    studio.locator('#incident-reset').click()
                    assert studio.locator('[data-stage="1"]').count()==0
                    first=studio.locator(f'[data-stage="0"][data-answer="{answer}"]')
                    assert first.evaluate("""e=>{
                        const lum=v=>v.match(/[0-9.]+/g).slice(0,3).map(Number).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);
                        const s=getComputedStyle(e),a=lum(s.color),b=lum(s.backgroundColor);
                        return e.getBoundingClientRect().height>=44&&(Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5;
                    }""")
                    first.press('Enter')
                    feedback=studio.locator('.incident-feedback').first
                    assert feedback.inner_text().startswith('Correct.') and feedback.evaluate('e=>e===document.activeElement')
                    assert studio.locator('[data-stage="0"][aria-pressed="true"]').get_attribute('data-answer')==str(answer)
                    studio.locator('[data-stage="0"][data-answer="'+str((answer+1)%3)+'"]').press('Enter')
                    assert studio.locator('[data-stage="0"][aria-pressed="true"]').get_attribute('data-answer')==str(answer)
                    assert not studio.locator('#incident-followup').is_visible()
                    studio.locator(f'[data-stage="1"][data-answer="{(answer+1)%3}"]').press('Enter')
                    assert studio.locator('#incident-followup').inner_text().startswith('Reconsider.')
                    assert studio.locator('.incident-defense a').get_attribute('href')=='#projects/p4'
                    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                    # A second case or route change retains the case's first decisions in memory.
                    other=case_ids[(case_ids.index(cid)+1)%3]
                    studio.locator(f'a[href="#incidents/{other}"]').click()
                    page.go_back();studio.locator(f'a[aria-current="page"][href="#incidents/{cid}"]').wait_for()
                    assert studio.locator('#incident-followup').inner_text().startswith('Reconsider.')
                    assert page.evaluate("localStorage.getItem('uea-ios-v1')")==previous
                    studio.locator('#incident-reset').press('Enter')
                    assert studio.locator('[data-stage="1"]').count()==0
                    assert studio.locator('[data-stage="0"]').first.evaluate('e=>e===document.activeElement')
                    studio.locator(f'[data-stage="0"][data-answer="{(answer+1)%3}"]').press('Enter')
                    assert studio.locator('.incident-feedback').first.inner_text().startswith('Reconsider.')
                    studio.locator(f'[data-stage="1"][data-answer="{answer}"]').press('Enter')
                    assert studio.locator('#incident-followup').inner_text().startswith('Correct.')
                    page.reload();studio.wait_for()
                    assert studio.locator('[data-stage="1"]').count()==0
                assert page.evaluate("localStorage.getItem('uea-ios-v1')")==previous
        print('PASS: incident studio three cases, two ordered decisions, wrong/correct, reset, keyboard, contrast/touch, route/history, evidence isolation and eight viewport/theme cases')
        # Isolated synthetic interview state; never a real learner response.
        rehearsal=browser.new_page();rehearsal.on('pageerror',lambda e: errors.append(str(e)))
        rehearsal.route('https://academy.test/**',serve)
        for width in (320,390,768,1440):
            for theme in ('light','dark'):
                rehearsal.set_viewport_size({'width':width,'height':844})
                rehearsal.goto('https://academy.test/#interview')
                studio=rehearsal.locator('.interview-studio');studio.wait_for()
                rehearsal.evaluate("(t)=>{localStorage.setItem('uea-theme',t);localStorage.setItem('uea-ios-v1',JSON.stringify({role:'senior',values:{evidence:'synthetic artifact'},projectNotes:{p1:'synthetic draft'}}))}",theme)
                rehearsal.reload();studio.wait_for()
                rehearsal.emulate_media(reduced_motion='reduce')
                track=studio.get_by_role('navigation',name='Interview tracks')
                assert track.get_by_role('link').count()==4
                assert track.locator('[aria-current=page]').get_attribute('href')=='#interview/senior'
                assert rehearsal.locator('.primary-nav a[href="#interview"]').get_attribute('aria-current')=='page'
                question=studio.get_by_label('Choose question');assert question.locator('option').count()==8
                question.select_option('#interview/senior/arc');rehearsal.wait_for_url('**/#interview/senior/arc')
                studio.get_by_role('heading',name='ARC and closure ownership').wait_for()
                assert studio.locator('.interview-comparison').count()==0
                response=studio.get_by_label('First response');record=studio.get_by_role('button',name='Record first response')
                response.focus();rehearsal.keyboard.press('Tab');rehearsal.keyboard.press('Shift+Tab')
                assert response.evaluate('e=>e.matches(":focus-visible")')
                assert record.evaluate("""e=>{
                    const lum=v=>v.match(/[0-9.]+/g).slice(0,3).map(Number).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);
                    const s=getComputedStyle(e),a=lum(s.color),b=lum(s.backgroundColor);
                    return e.getBoundingClientRect().height>=44&&(Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5;
                }""")
                before=rehearsal.evaluate("JSON.parse(localStorage.getItem('uea-ios-v1'))")
                response.fill('   ');record.press('Enter');assert studio.locator('#interview-status').inner_text()=='Write a response before recording.'
                assert rehearsal.evaluate("JSON.parse(localStorage.getItem('uea-ios-v1'))")==before
                value=f'Synthetic ownership reasoning {width} {theme}'
                response.fill(value);record.press('Enter')
                assert studio.locator('#interview-status').inner_text()=='First response saved on this browser.'
                assert studio.locator('#interview-compare-title').evaluate('e=>e===document.activeElement')
                assert response.get_attribute('readonly') is not None and response.input_value()==value
                assert studio.locator('.interview-comparison li').count()==2
                assert studio.locator('.interview-count').inner_text()=='1 of 8 first responses recorded (not scored)'
                stored=rehearsal.evaluate("JSON.parse(localStorage.getItem('uea-ios-v1'))")
                assert stored.pop('interviewResponses')=={'arc':value} and stored==before
                assert rehearsal.evaluate('document.documentElement.scrollWidth<=innerWidth')
                studio.get_by_role('link',name='Next question').click();rehearsal.wait_for_url('**/#interview/senior/state')
                studio.get_by_role('heading',name='SwiftUI state, identity and rendering').wait_for()
                assert studio.locator('.interview-comparison').count()==0 and response.input_value()==''
                rehearsal.go_back();studio.locator('#interview-compare-title').wait_for();assert response.input_value()==value
                track.get_by_role('link',name='Systems Architect').press('Enter');rehearsal.wait_for_url('**/#interview/architect')
                track.locator('a[aria-current=page][href="#interview/architect"]').wait_for()
                question.select_option('#interview/architect/arc');rehearsal.wait_for_url('**/#interview/architect/arc')
                studio.locator('#interview-compare-title').wait_for()
                assert response.input_value()==value and response.get_attribute('readonly') is not None
                track.get_by_role('link',name='All topics').press('Enter');rehearsal.wait_for_url('**/#interview/all')
                track.locator('a[aria-current=page][href="#interview/all"]').wait_for()
                assert question.locator('option').count()==11
                question.select_option('#interview/all/lead');rehearsal.wait_for_url('**/#interview/all/lead')
                studio.get_by_role('heading',name='Architecture defense: resilient payment client').wait_for()
                rehearsal.goto('https://academy.test/#interview/all/arc');studio.locator('#interview-compare-title').wait_for()
                rehearsal.reload();studio.locator('#interview-compare-title').wait_for();assert response.input_value()==value
                assert rehearsal.evaluate("JSON.parse(localStorage.getItem('uea-ios-v1')).values.evidence")=='synthetic artifact'
                assert rehearsal.evaluate('document.documentElement.scrollWidth<=innerWidth')
        rehearsal.close()
        print('PASS: role interview tracks and all 11 prompts, first response locked across tracks/reload, comparison withheld, keyboard/focus, evidence isolation, touch/contrast, eight viewport/theme cases')
        # Directory: dedicated mechanisms versus shared replay, one direct path per mounted lesson.
        expected_links=['#values/practice','#arc/practice','#state/practice','#actors/practice','#http/practice','#outbox/practice','#boundaries/practice','#security/practice','#testing/practice','#performance/practice']
        for width in (320,390,768,1440):
            for theme in ('light','dark'):
                page.set_viewport_size({'width':width,'height':844})
                page.goto('https://academy.test/#playground')
                directory=page.locator('.practice-directory')
                directory.wait_for()
                page.evaluate("(t)=>{localStorage.setItem('uea-theme',t);document.documentElement.dataset.theme=t}",theme)
                page.emulate_media(reduced_motion='reduce')
                previous=page.evaluate("JSON.parse(localStorage.getItem('uea-ios-v1')).values.evidence")
                assert directory.get_by_role('heading',name='Mechanism experiments').is_visible()
                assert directory.get_by_role('heading',name='Shared replay practice').count()==0
                assert directory.locator('section').nth(0).locator('article').count()==10
                assert directory.locator('section').count()==2
                assert directory.get_by_role('heading',name='Problem-first investigations').is_visible()
                assert directory.locator('section').nth(1).locator('article').count()==2
                links=directory.get_by_role('link')
                assert links.evaluate_all('(els)=>els.map(e=>e.getAttribute("href"))')==expected_links+['#testing','#performance/demonstrate']
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                first=links.first
                first.focus();page.keyboard.press('Tab');page.keyboard.press('Shift+Tab')
                assert first.evaluate('e=>e.matches(":focus-visible")')
                assert links.evaluate_all('''els=>els.every(e=>{
                    const lum=v=>v.match(/[0-9.]+/g).slice(0,3).map(Number).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);
                    const a=lum(getComputedStyle(e).color),b=lum(getComputedStyle(e.closest("article")).backgroundColor);
                    return e.getBoundingClientRect().height>=44&&(Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5;
                })''')
                cards=directory.locator('section').nth(0).locator('article')
                if width<=390:
                    assert cards.nth(1).bounding_box()['y']>cards.nth(0).bounding_box()['y']
                    assert abs(cards.nth(1).bounding_box()['x']-cards.nth(0).bounding_box()['x'])<2
                elif width==1440:
                    assert abs(cards.nth(1).bounding_box()['y']-cards.nth(0).bounding_box()['y'])<2
                    assert cards.nth(1).bounding_box()['x']>cards.nth(0).bounding_box()['x']
                for href in expected_links:
                    directory.locator('a[href="'+href+'"]').press('Enter')
                    page.wait_for_url('**/'+href)
                    page.locator('.topic-tabs button[aria-pressed=true]').filter(has_text='Practice').wait_for()
                    assert page.locator('#interactive .lab').is_visible()
                    if href=='#security/practice':
                        lab=page.locator('.security-lab')
                        state=lab.locator('#security-device');policy=lab.locator('#security-policy')
                        session=lab.locator('#security-session');pred=lab.locator('#security-prediction')
                        out=lab.locator('#security-output');result=lab.get_by_role('status')
                        run=lab.get_by_role('button',name='Run lock-state experiment',exact=True)
                        reset=lab.get_by_role('button',name='Reset lock-state experiment',exact=True)
                        evidence_before=page.evaluate("JSON.parse(localStorage.getItem('uea-ios-v1')).security?.evidence??null")
                        assert not out.is_visible()
                        assert result.is_visible() and result.get_attribute('aria-atomic')=='true'
                        assert 'Choose a prediction' in result.inner_text()
                        run.click();assert not out.is_visible()
                        assert 'Choose a prediction' in result.inner_text()
                        pred.select_option('read');run.click()
                        assert out.is_visible() and 'Prediction differed.' in result.inner_text()
                        assert lab.locator('#security-counts').inner_text()=='Network requests: 0'
                        policy.select_option('after-first')
                        assert pred.input_value()=='' and not out.is_visible()
                        pred.select_option('read');run.click()
                        assert 'Prediction matched.' in result.inner_text()
                        assert lab.locator('#security-counts').inner_text()=='Network requests: 1'
                        session.select_option('revoked');pred.select_option('denied');run.click()
                        assert 'Prediction matched.' in result.inner_text() and 'authorization failed' in result.inner_text()
                        assert lab.locator('#security-counts').inner_text()=='Network requests: 1'
                        assert lab.locator('a[href="#security/demonstrate"]').is_visible()
                        for native_path in ('docs/SECURE_RECEIPT.md','swift-labs/Sources/AcademyCore/SecureReceiptRefresh.swift','swift-labs/Tests/AcademyCoreTests/SecureReceiptRefreshTests.swift'):
                            assert lab.locator('a[href="https://github.com/irshadpc/ios-engineering-academy/blob/main/'+native_path+'"]').is_visible()
                        assert lab.locator('a[href*="/solutions/"]').count()==0
                        assert lab.locator('select,button').evaluate_all('''els=>els.every(e=>{
                            const lum=v=>v.match(/[0-9.]+/g).slice(0,3).map(Number).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);
                            const a=lum(getComputedStyle(e).color),b=lum(getComputedStyle(e).backgroundColor);
                            return e.getBoundingClientRect().height>=44&&(Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5;
                        })''')
                        run.focus();page.keyboard.press('Tab');page.keyboard.press('Shift+Tab')
                        assert run.evaluate('e=>e.matches(":focus-visible")')
                        if width in (320,1440):
                            lab.locator('#security-lab-title').scroll_into_view_if_needed()
                            page.screenshot(path=f'browser-evidence/security-lock-{width}-{theme}.png')
                        state.select_option('boot');pred.select_option('deferred');run.click()
                        assert 'Prediction matched.' in result.inner_text()
                        assert lab.locator('#security-counts').inner_text()=='Network requests: 0'
                        reset.click();assert not out.is_visible() and pred.input_value()=='' and state.input_value()=='relocked'
                        assert 'Choose a prediction' in result.inner_text()
                        assert page.evaluate("JSON.parse(localStorage.getItem('uea-ios-v1')).security?.evidence??null")==evidence_before
                    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                    page.go_back();directory.wait_for()
                directory.get_by_role('link',name='Open investigation',exact=False).press('Enter')
                page.wait_for_url('**/#testing')
                page.locator('.investigation').wait_for(state='visible')
                assert page.locator('.topic-tabs button[aria-pressed=true]').filter(has_text='Understand').is_visible()
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                page.go_back();directory.wait_for()
                directory.get_by_role('link',name='Inspect profiling evidence',exact=False).press('Enter')
                page.wait_for_url('**/#performance/demonstrate')
                page.locator('.performance-evidence').wait_for(state='visible')
                assert page.locator('.topic-tabs button[aria-pressed=true]').inner_text()=='Demonstrate'
                page.go_back();directory.wait_for()
                page.keyboard.press('Control+k')
                page.locator('#search').fill('profiling evidence rollback')
                hit=page.locator('#nav').get_by_role('link',name='Profiling evidence · Trace comparison')
                assert hit.get_attribute('href')=='#performance/demonstrate'
                hit.press('Enter');page.locator('.performance-evidence').wait_for()
                page.keyboard.press('Control+k')
                page.locator('#search').fill('approximately how long is one frame interval')
                question=page.locator('#nav .search-question')
                assert question.count()==1 and question.get_attribute('href')=='#performance/analyze'
                assert '16.7 ms' not in question.inner_text()
                assert question.evaluate('e=>e.getBoundingClientRect().height>=44')
                assert question.evaluate('''e=>{
                    const lum=v=>v.match(/[0-9.]+/g).slice(0,3).map(Number).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);
                    const surface=e.closest('dialog')?.open?e.closest('dialog'):e.closest('aside');
                    const background=getComputedStyle(surface).backgroundColor;
                    const b=lum(background==='rgba(0, 0, 0, 0)'?getComputedStyle(document.body).backgroundColor:background),a=lum(getComputedStyle(e).color);
                    return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5;
                }''')
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                question.focus();page.keyboard.press('Tab');page.keyboard.press('Shift+Tab')
                assert question.evaluate('e=>e.matches(":focus-visible")')
                if width in (320,1440):
                    page.screenshot(path=f'browser-evidence/question-search-{width}-{theme}.png')
                question.press('Enter')
                page.wait_for_url('**/#performance/analyze')
                page.locator('.topic-tabs button[aria-pressed=true]').filter(has_text='Analyze').wait_for()
                assert page.locator('#choices').is_visible() and not page.locator('#feedback').is_visible()
                page.keyboard.press('Control+k')
                page.locator('#search').fill('stale receipt search')
                search_hit=page.locator('#nav').get_by_role('link',name='Stale receipt search · Production investigation')
                assert search_hit.get_attribute('href')=='#testing'
                search_hit.press('Enter')
                page.wait_for_url('**/#testing')
                page.locator('.investigation').wait_for(state='visible')
                assert page.evaluate("JSON.parse(localStorage.getItem('uea-ios-v1')).values.evidence")==previous
        print('PASS: Playground ten mechanisms, two investigations, actual Practice/Understand/Demonstrate paths, prompt-only knowledge check search to Analyze, keyboard focus/contrast/touch, responsive geometry, no overflow, evidence across eight viewport/theme cases')
        for width in (320,390,768,1440):
            for theme in ('light','dark'):
                page.set_viewport_size({'width':width,'height':844})
                page.goto('https://academy.test/#projects')
                studio=page.locator('.project-studio');studio.get_by_role('heading',name='P1 · PocketLedger domain').wait_for()
                page.evaluate("(t)=>{localStorage.setItem('uea-theme',t);document.documentElement.dataset.theme=t}",theme)
                page.emulate_media(reduced_motion='reduce')
                before_evidence=page.evaluate("JSON.parse(localStorage.getItem('uea-ios-v1')).values.evidence")
                picker=studio.get_by_role('navigation',name='Project milestones')
                links=picker.get_by_role('link')
                assert links.count()==4
                assert picker.locator('[aria-current=page]').get_attribute('href')=='#projects/p1'
                assert studio.get_by_role('heading',name='P1 · PocketLedger domain').is_visible()
                assert page.locator('.primary-nav a[href="#projects"]').get_attribute('aria-current')=='page'
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                first=links.first
                first.focus();page.keyboard.press('Tab');page.keyboard.press('Shift+Tab')
                assert first.evaluate('e=>e.matches(":focus-visible")')
                assert links.evaluate_all("""els=>els.every(e=>{
                    const lum=v=>v.match(/[0-9.]+/g).slice(0,3).map(Number).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);
                    const a=lum(getComputedStyle(e.querySelector('strong')).color),b=lum(getComputedStyle(e).backgroundColor);
                    return e.getBoundingClientRect().height>=44&&(Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5;
                })""")
                note=studio.get_by_label('Evidence draft');save=studio.get_by_role('button',name='Save draft')
                val=f'P1 test reference {width} {theme}'
                note.fill(val);save.press('Enter')
                assert studio.locator('#project-note-status').inner_text()=='Draft saved on this browser.'
                links.nth(1).press('Enter')
                page.wait_for_url('**/#projects/p2')
                studio.get_by_role('heading',name='P2 · Concurrent ledger core').wait_for()
                assert note.input_value()!=val
                note.fill('P2: outbox test reference');save.press('Enter')
                links.nth(2).press('Enter')
                page.wait_for_url('**/#projects/p3')
                studio.get_by_role('heading',name='P3 · Native client (Mac extension)').wait_for()
                assert 'Mac/Xcode required' in studio.locator('pre').inner_text()
                links.nth(3).press('Enter')
                page.wait_for_url('**/#projects/p4')
                studio.get_by_role('heading',name='P4 · Architecture defense').wait_for()
                assert 'manual review required' in studio.locator('pre').inner_text()
                assert studio.get_by_role('heading',name='Build plan').is_visible()
                assert studio.locator('.project-plan li').count()==7
                defense=studio.locator('.defense-workspace')
                studio.get_by_role('button',name='Prepare defense').press('Enter')
                assert defense.locator('#defense-title').evaluate('e=>e===document.activeElement')
                assert defense.get_by_role('textbox').count()==5
                prior=page.evaluate("JSON.parse(localStorage.getItem('uea-ios-v1'))")
                for field in defense.get_by_role('textbox').all():field.fill('')
                correctness=defense.get_by_role('textbox',name='Correctness')
                correctness.fill(f'ADR reference {width} {theme}')
                defense.get_by_role('textbox',name='Failure coverage').fill('   ')
                assert defense.locator('#defense-count').inner_text()=='1 of 5 dimensions drafted (not scored)'
                assert defense.locator('#defense-save-status').inner_text()=='Unsaved changes.'
                assert page.evaluate("JSON.parse(localStorage.getItem('uea-ios-v1'))")==prior
                save_defense=defense.get_by_role('button',name='Save defense draft')
                correctness.focus();page.keyboard.press('Tab');page.keyboard.press('Shift+Tab')
                assert correctness.evaluate('e=>e.matches(":focus-visible")')
                assert save_defense.evaluate("""e=>{
                    const lum=v=>v.match(/[0-9.]+/g).slice(0,3).map(Number).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);
                    const s=getComputedStyle(e),a=lum(s.color),b=lum(s.backgroundColor);
                    return e.getBoundingClientRect().height>=44&&(Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5;
                }""")
                save_defense.press('Enter')
                assert defense.locator('#defense-save-status').inner_text()=='Defense draft saved on this browser.'
                stored=page.evaluate("JSON.parse(localStorage.getItem('uea-ios-v1'))")
                assert stored.pop('defenseDraft')['correctness']==f'ADR reference {width} {theme}'
                prior.pop('defenseDraft',None)
                assert stored==prior
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                page.reload();defense.wait_for()
                assert correctness.input_value()==f'ADR reference {width} {theme}'
                assert defense.locator('#defense-count').inner_text()=='1 of 5 dimensions drafted (not scored)'
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                page.go_back();page.wait_for_url('**/#projects/p3')
                studio.get_by_role('heading',name='P3 · Native client (Mac extension)').wait_for()
                page.go_back();page.wait_for_url('**/#projects/p2')
                studio.get_by_role('heading',name='P2 · Concurrent ledger core').wait_for()
                assert note.input_value()=='P2: outbox test reference'
                page.go_forward();page.wait_for_url('**/#projects/p3')
                studio.get_by_role('heading',name='P3 · Native client (Mac extension)').wait_for()
                page.goto('https://academy.test/#projects/p1')
                studio.get_by_role('heading',name='P1 · PocketLedger domain').wait_for();assert note.input_value()==val
                page.reload();studio.wait_for();assert note.input_value()==val
                assert page.evaluate("JSON.parse(localStorage.getItem('uea-ios-v1')).values.evidence")==before_evidence
        print('PASS: project milestones, deep links, legacy route, draft isolation/persistence, keyboard/focus, contrast, no overflow, eight viewport/theme cases')
        print('PASS: five architecture defense dimensions, manual assessment, unsaved and saved states, evidence isolation, reload, keyboard/focus, contrast and eight viewport/theme cases')
        # Isolate the review learner's test state from the other browser regressions.
        recall=browser.new_page();recall.on('pageerror',lambda e: errors.append(str(e)))
        recall.route('https://academy.test/**',serve)
        for width in (320,390,768,1440):
            for theme in ('light','dark'):
                recall.set_viewport_size({'width':width,'height':844})
                recall.goto('https://academy.test/#review')
                recall.get_by_role('heading',name='Review queue').wait_for()
                recall.evaluate("""t=>{localStorage.setItem('uea-theme',t);localStorage.setItem('uea-ios-v1',JSON.stringify({values:{evidence:'existing test output',review:{stage:1,due:Date.now()-86400000,correct:true}},arc:{review:{stage:0,due:Date.now()-172800000,correct:false}},actors:{review:{stage:2,due:Date.now()+86400000,correct:true}}}))}""",theme)
                recall.reload();summary=recall.locator('.review-summary');summary.wait_for()
                recall.emulate_media(reduced_motion='reduce')
                recall.goto('https://academy.test/#home')
                next_recall=recall.locator('.home-shortcuts a[href="#review/arc"]')
                next_recall.wait_for()
                assert next_recall.inner_text()=='Recall next · 2 due'
                assert next_recall.get_attribute('aria-label').endswith(', 2 due')
                assert recall.evaluate('document.documentElement.scrollWidth<=innerWidth')
                next_recall.focus()
                next_recall.press('Enter')
                recall.locator('#recall-form').wait_for()
                recall.goto('https://academy.test/#review')
                summary.wait_for()
                assert summary.locator('strong').all_inner_texts()==['2','1','8']
                due=recall.locator('.review-due')
                links=due.get_by_role('link',name='Recall')
                assert links.evaluate_all('(els)=>els.map(e=>e.getAttribute("href"))')==['#review/arc','#review/values']
                assert links.evaluate_all("""els=>els.every(e=>{
                   const lum=v=>v.match(/[0-9.]+/g).slice(0,3).map(Number).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);
                   const s=getComputedStyle(e),a=lum(s.color),b=lum(s.backgroundColor);
                   return e.getBoundingClientRect().height>=44&&(Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5;
                })""")
                assert recall.evaluate('document.documentElement.scrollWidth<=innerWidth')
                links.nth(1).focus();recall.keyboard.press('Tab');recall.keyboard.press('Shift+Tab')
                assert links.nth(1).evaluate('e=>e.matches(":focus-visible")')
                links.nth(1).press('Enter')
                recall.locator('#recall-form').wait_for()
                assert recall.locator('.primary-nav a[href="#review"]').get_attribute('aria-current')=='page'
                assert recall.get_by_role('radio').count()==3
                assert recall.locator('#recall-feedback').inner_text()==''
                assert recall.evaluate('document.documentElement.scrollWidth<=innerWidth')
                recall.get_by_role('radio').nth(1).check()
                recall.get_by_role('button',name='Check answer').press('Enter')
                assert recall.locator('#recall-feedback').inner_text().startswith('Not yet.')
                assert recall.get_by_role('button',name='Check answer').is_disabled()
                recall.get_by_role('link',name='Back to queue').click();summary.wait_for()
                assert summary.locator('strong').all_inner_texts()==['2','1','8']
                recall.goto('https://academy.test/#review/values')
                recall.locator('#recall-form').wait_for()
                assert 'Repeated recall' in recall.locator('.recall-card .muted').inner_text()
                recall.get_by_role('radio').first.check()
                recall.get_by_role('button',name='Check answer').press('Enter')
                assert recall.locator('#recall-feedback').inner_text().startswith('Correct.')
                recall.reload()
                recall.get_by_text('This review is not due.',exact=False).wait_for()
                assert recall.locator('#recall-form').count()==0
                stored=recall.evaluate("JSON.parse(localStorage.getItem('uea-ios-v1')).values")
                assert stored['firstAlternate']['correct'] is False and stored['lastAlternate']['correct'] is True
                assert stored['alternateAttempts']==2 and stored['review']['stage']==1 and stored['evidence']=='existing test output'
                recall.go_back()
                recall.goto('https://academy.test/#review')
                summary.wait_for();assert summary.locator('strong').all_inner_texts()==['1','2','8']
                recall.goto('https://academy.test/#review/actors')
                recall.get_by_text('This review is not due.',exact=False).wait_for()
                assert recall.locator('#recall-form').count()==0
        print('PASS: review queue partitions, ordered due actions, alternate prompt, wrong/correct response, early review lock, persistence and evidence isolation, keyboard/contrast/overflow, eight viewport/theme cases')
        review_screenshots(recall,'after');recall.close()
        # Simulate browser quota rejection without altering real learner storage.
        evidence_page=browser.new_page();evidence_page.on('pageerror',lambda e: errors.append(str(e)))
        evidence_page.route('https://academy.test/**',serve)
        for width in (320,390,768,1440):
            for theme in ('light','dark'):
                evidence_page.set_viewport_size({'width':width,'height':844})
                evidence_page.goto('https://academy.test/#values/demonstrate')
                evidence_page.locator('#evidence').wait_for()
                evidence_page.evaluate("""t=>{
                    localStorage.setItem('uea-theme',t);
                    localStorage.setItem('uea-ios-v1',JSON.stringify({values:{evidence:'prior trace',review:{stage:1,due:999,correct:true}}}));
                }""",theme)
                evidence_page.reload()
                evidence_page.locator('#evidence').wait_for()
                evidence_page.emulate_media(reduced_motion='reduce')
                evidence_page.evaluate("""()=>{
                    window.originalSetItem=Storage.prototype.setItem;
                    Storage.prototype.setItem=function(key,value){
                        if(key==='uea-ios-v1')throw new DOMException('Synthetic quota rejection','QuotaExceededError');
                        return window.originalSetItem.call(this,key,value);
                    };
                }""")
                evidence_page.locator('#evidence').fill('new trace')
                evidence_page.locator('#record').focus()
                evidence_page.locator('#record').press('Enter')
                status=evidence_page.locator('#recordStatus')
                assert status.inner_text().startswith('Could not save in this browser.')
                assert evidence_page.locator('#evidence').input_value()=='new trace'
                assert evidence_page.evaluate("JSON.parse(localStorage.getItem('uea-ios-v1')).values.evidence")=='prior trace'
                assert evidence_page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                # Return a boolean, not the native method (Playwright auto-invokes functions).
                assert evidence_page.evaluate('()=>{Storage.prototype.setItem=window.originalSetItem;return Storage.prototype.setItem===window.originalSetItem;}')
                evidence_page.locator('#record').press('Enter')
                assert status.inner_text().startswith('Saved locally.')
                evidence_page.reload()
                evidence_page.locator('#evidence').wait_for()
                assert evidence_page.locator('#evidence').input_value()=='new trace'
                assert evidence_page.evaluate("JSON.parse(localStorage.getItem('uea-ios-v1')).values.review.stage")==1
        evidence_page.close()
        print('PASS: evidence quota failure, draft retention, keyboard retry, persisted evidence and review isolation, eight viewport/theme cases')

        incident_screenshots(page,'after')
        interview_screenshots(page,'after')
        boundary_screenshots(page,'after')
        frame_screenshots(page,'after')
        testing_screenshots(page,'after')
        outbox_screenshots(page,'after')
        http_screenshots(page,'after')
        project_screenshots(page,'after')
        defense_screenshots(page,'after')
        directory_screenshots(page,'after')
        actor_screenshots(page,'after')
        identity_screenshots(page,'after')
        lesson_screenshots(page,'after')
        resume_screenshots(page,'after')
        for width in (320,390,768,1440):
            for theme in ('light','dark'):
                tab=browser.new_page(viewport={'width':width,'height':844},color_scheme=theme,reduced_motion='reduce')
                tab.on('pageerror',lambda e: errors.append(str(e)))
                tab.route('https://academy.test/**',serve)
                tab.goto('https://academy.test/#swift/reentry')
                tab.get_by_role('heading',name='Actor reentrancy',exact=True).wait_for()
                tab.evaluate('(t)=>document.documentElement.dataset.theme=t',theme)
                tab.evaluate("localStorage.setItem('uea-ios-v1',JSON.stringify({testing:{evidence:'preserve'}}))")
                saved=tab.evaluate("localStorage.getItem('uea-ios-v1')")
                case=tab.locator('[aria-label="Draft approval"]')
                assert case.is_hidden()
                tab.locator('.revision-options button').first.press('Enter')
                run=case.locator('button')
                answer=case.locator('#draft-guess')
                assert run.is_disabled() and run.bounding_box()['height']>=44
                answer.select_option('no')
                run.press('Enter')
                assert 'Reconsider. Policy violation' in case.inner_text()
                assert 'Mira · v3 · Approved' in case.inner_text()
                case.locator('#draft-policy').select_option('revision')
                assert run.is_disabled() and case.locator('.draft-review').is_hidden()
                answer.select_option('no')
                run.press('Enter')
                assert 'Correct prediction' in case.inner_text() and 'Mira · v3 · Review again' in case.inner_text()
                assert tab.evaluate('document.documentElement.scrollWidth<=innerWidth')
                case.locator('ol').scroll_into_view_if_needed()
                tab.screenshot(path=f'browser-evidence/draft-{width}-{theme}.png')
                case.locator('#draft-edit').select_option('none')
                answer.select_option('yes')
                run.press('Enter')
                assert 'Mira · v1 · Approved' in case.inner_text()
                tab.locator('.revision-detail').get_by_role('button',name='Try again').press('Enter')
                assert case.is_hidden() and answer.input_value()==''
                tab.goto('https://academy.test/#swift')
                tab.reload()
                tab.get_by_role('heading',name='Actor reentrancy',exact=True).wait_for()
                assert case.is_hidden() and tab.evaluate("localStorage.getItem('uea-ios-v1')")==saved
                tab.close()
        print('PASS: lesson workspace splitting/stacking, section stepper keyboard/focus, preserved lab/quiz/evidence, named adjacent lessons, eight viewport/theme cases')
        assert not errors,errors
        browser.close();print('PASS: mobile viewport, navigation, role path, quiz feedback, replay, persistence, incident, no page errors')
finally: pass
