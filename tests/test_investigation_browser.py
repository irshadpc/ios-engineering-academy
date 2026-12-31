from pathlib import Path
import mimetypes, os
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
evidence=root/'browser-evidence'
evidence.mkdir(exist_ok=True)
baseline=Path(os.getenv('ACADEMY_BASELINE', str(root/'.baseline'/'site')))
def route_site(page, site):
    def serve(route):
        path=urlsplit(route.request.url).path.lstrip('/') or 'index.html'
        f=site/path
        route.fulfill(status=200,body=f.read_bytes(),content_type=mimetypes.guess_type(f.name)[0] or 'application/octet-stream') if f.is_file() else route.fulfill(status=404,body='not found')
    page.route('https://academy.test/**',serve)

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
    errors=[]
    for width in (320,390,768,1440):
        for theme in ('light','dark'):
            page=browser.new_page(viewport={'width':width,'height':844},color_scheme=theme,reduced_motion='reduce')
            page.on('pageerror',lambda e: errors.append(str(e)))
            route_site(page,root/'site')
            for variant,site in [('before',baseline),('after',root/'site')]:
                if variant=='before' and not site.is_dir():
                    continue
                home=browser.new_page(viewport={'width':width,'height':844},color_scheme=theme,reduced_motion='reduce')
                home.on('pageerror',lambda e: errors.append(str(e)))
                route_site(home,site)
                home.goto('https://academy.test/#home')
                home.locator('#resume-title').wait_for()
                home.evaluate('(t)=>document.documentElement.dataset.theme=t',theme)
                home.screenshot(path=str(evidence/f'learning-{variant}-{width}-{theme}.png'))
                if variant=='after':
                    assert home.evaluate('document.documentElement.scrollWidth<=innerWidth')
                    assert home.locator('.hero-art svg').is_visible()
                    if width==1440:
                        assert home.locator('.home-progress').bounding_box()['x']>home.locator('.home-resume').bounding_box()['x']
                        assert home.locator('.primary-nav').bounding_box()['width']<250
                    step=home.locator('.mechanism-steps').first
                    assert step.locator('ol').is_hidden()
                    step.locator('summary').press('Enter')
                    assert step.locator('li').first.is_visible()
                    assert home.evaluate('document.documentElement.scrollWidth<=innerWidth')
                    tabs=home.locator('.primary-nav a')
                    assert tabs.count()==5
                    for link in tabs.all():
                        assert link.evaluate("""a=>{
                            const r=a.getBoundingClientRect()
                            const label=[...a.children].find(x=>x.tagName==='SPAN' && x.offsetWidth)
                            const box=label.getBoundingClientRect()
                            return r.width>=44 && r.height>=44 && box.left>=r.left-1 && box.right<=r.right+1 &&
                              box.height<=parseFloat(getComputedStyle(label).lineHeight)+1 &&
                              r.bottom<=innerHeight && r.left>=0 && r.right<=innerWidth
                        }"""), (width,theme,link.inner_text())
                    if width<=390:
                        assert home.locator('.primary-nav .tab-short:visible').count()==4
                        assert home.get_by_role('link',name='Labs · Playground',exact=True).count()==1
                        assert home.locator('.primary-nav').evaluate("""nav=>{
                            const lum=rgb=>{
                              const a=rgb.match(/[0-9]+/g).slice(0,3).map(Number).map(n=>n/255)
                              return a.reduce((v,c,i)=>v+[.2126,.7152,.0722][i]*(c<=.04045?c/12.92:((c+.055)/1.055)**2.4),0)
                            }
                            return [...nav.children].every(a=>{
                              const fg=lum(getComputedStyle(a).color)
                              const bg=lum(getComputedStyle(a.hasAttribute('aria-current')?a:nav).backgroundColor)
                              return (Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05)>=4.5
                            })
                        }""")
                    home.evaluate("localStorage.setItem('uea-ios-v1',JSON.stringify({testing:{evidence:'kept'}}))")
                    tabs.first.focus()
                    home.keyboard.press('Tab')
                    assert tabs.nth(1).evaluate("a=>a===document.activeElement && getComputedStyle(a).outlineStyle!='none'")
                    home.keyboard.press('Enter')
                    home.locator('.primary-nav [href="#playground"][aria-current="page"]').wait_for()
                    home.go_back()
                    home.locator('#resume-title').wait_for()
                    assert home.locator('.primary-nav [aria-current="page"]').get_attribute('href')=='#home'
                    assert home.evaluate("JSON.parse(localStorage.getItem('uea-ios-v1')).testing.evidence")=='kept'
                rail=home.locator('.primary-nav').bounding_box()
                home.goto('https://academy.test/#values/understand')
                home.locator('.lesson-header').wait_for()
                home.evaluate('window.scrollTo(0,0)')
                home.screenshot(path=str(evidence/f'reading-{variant}-{width}-{theme}.png'))
                if variant=='after':
                    outline=home.locator('.reading-map')
                    assert outline.evaluate('e=>e.open')==(width==1440)
                    if width==1440:
                        nav=home.locator('.primary-nav').bounding_box()
                        assert abs(nav['x']-rail['x'])<2 and abs(nav['width']-rail['width'])<2
                        assert nav['x']+nav['width']<=home.locator('.lesson-header').bounding_box()['x']
                    else:
                        outline.locator('summary').press('Enter')
                    assert outline.locator('svg').is_visible()
                    assert outline.locator('button').count()==5
                    assert home.evaluate('document.documentElement.scrollWidth<=innerWidth')
                    saved=home.evaluate("localStorage.getItem('uea-ios-v1')")
                    jump=outline.get_by_role('button',name='Mental model',exact=True)
                    assert jump.bounding_box()['height']>=44
                    jump.press('Enter')
                    assert home.evaluate("document.activeElement.matches('.reading-copy > h2') && document.activeElement.textContent==='Mental model'")
                    assert home.url.endswith('#values/understand')
                    assert home.evaluate("localStorage.getItem('uea-ios-v1')")==saved
                    assert outline.evaluate('e=>e.open')==(width==1440)
                    home.locator('#lesson-tab-1').press('Enter')
                    home.locator('#cow-title').wait_for()
                    assert outline.is_hidden() and home.url.endswith('#values/practice')
                    home.go_back()
                    outline.wait_for()
                    assert home.evaluate('document.documentElement.scrollWidth<=innerWidth')
                home.close()
            page.goto('https://academy.test/#swift/sendable')
            page.get_by_role('heading',name='Sendable',exact=True).wait_for()
            page.evaluate('(t)=>document.documentElement.dataset.theme=t',theme)
            page.evaluate("localStorage.setItem('uea-ios-v1',JSON.stringify({testing:{evidence:'preserve'}}))")
            saved=page.evaluate("localStorage.getItem('uea-ios-v1')")
            for topic in ('sendable','swift6'):
                page.goto('https://academy.test/#swift/'+topic)
                page.wait_for_function("id=>document.querySelector('#revision-topic')?.value===id",arg=topic)
                case=page.locator('[aria-label="Receipt capture experiment"]')
                assert case.is_hidden()
                page.locator('.revision-options button').first.press('Enter')
                run=case.locator('button')
                answer=case.locator('#send-guess')
                assert run.is_disabled() and run.bounding_box()['height']>=44
                answer.select_option('clean')
                run.press('Enter')
                assert 'Reconsider. Error' in case.inner_text()
                case.locator('#send-mode').select_option('5')
                assert run.is_disabled() and case.locator('.send-review').is_hidden()
                answer.select_option('warning')
                run.press('Enter')
                assert 'Correct. Warning' in case.inner_text()
                case.locator('#send-capture').select_option('snapshot')
                assert 'amount = draft.amount' in case.inner_text()
                answer.select_option('clean')
                run.press('Enter')
                assert 'Export 100 · draft 150' in case.inner_text()
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                case.locator('[aria-live]').scroll_into_view_if_needed()
                page.screenshot(path=str(evidence/f'capture-{topic}-{width}-{theme}.png'))
                page.locator('.revision-detail').get_by_role('button',name='Try again').press('Enter')
                assert case.is_hidden() and answer.input_value()=='' and case.locator('#send-mode').input_value()=='6'
            page.goto('https://academy.test/#swift')
            page.reload()
            page.get_by_role('heading',name='Swift 6 strict concurrency',exact=True).wait_for()
            assert case.is_hidden() and page.evaluate("localStorage.getItem('uea-ios-v1')")==saved
            page.close()
    for width in (320,390,768,1440):
        for theme in ('light','dark'):
            page=browser.new_page(viewport={'width':width,'height':844},color_scheme=theme,reduced_motion='reduce')
            page.on('pageerror',lambda e: errors.append(str(e)))
            route_site(page,root/'site')
            page.goto('https://academy.test/#testing')
            lab=page.locator('.investigation');lab.wait_for()
            page.evaluate('(t)=>document.documentElement.dataset.theme=t',theme)
            page.evaluate("localStorage.setItem('uea-ios-v1',JSON.stringify({testing:{evidence:'existing learner evidence'},lastLesson:'testing',lastSection:'understand'}))")
            page.reload();lab.wait_for()
            page.evaluate('(t)=>document.documentElement.dataset.theme=t',theme)
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            assert lab.locator('#investigation-output').is_hidden()
            assert lab.locator('.investigation-native').is_hidden()
            assert lab.locator('#investigation-transfer').is_hidden()
            lab.locator('#investigation-hypothesis').focus()
            assert lab.locator('#investigation-hypothesis').evaluate('(el)=>el.matches(":focus-visible")')
            for control in lab.locator('select:visible,button:visible').all():
                assert control.bounding_box()['height']>=44
            # Protocol: predict, run, inspect, retry, reflect, transfer; no learner credit.
            lab.locator('#investigation-hypothesis').select_option('isolation')
            lab.locator('#investigation-order').select_option('forward')
            lab.locator('#investigation-prediction').select_option('A')
            lab.get_by_role('button',name='Run experiment').press('Enter')
            assert 'Prediction differed' in lab.locator('#investigation-status').inner_text()
            native=lab.locator('.investigation-native')
            assert native.is_visible()
            assert native.locator('code').inner_text()=='cd swift-labs && swift test --filter ReceiptSearchTests'
            assert native.get_by_role('link',name='Open the Swift starter').get_attribute('href').endswith('/swift-labs/Sources/AcademyCore/ReceiptSearch.swift')
            assert native.get_by_role('link',name='Inspect the deterministic tests').get_attribute('href').endswith('/swift-labs/Tests/AcademyCoreTests/ReceiptSearchTests.swift')
            assert native.get_by_role('link',name='Review the challenge guide after your first attempt').get_attribute('href').endswith('/docs/RECEIPT_SEARCH.md')
            native.get_by_role('link',name='Open the Swift starter').focus()
            assert native.get_by_role('link',name='Open the Swift starter').evaluate('(el)=>el.matches(":focus-visible")')
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            assert 'observed B · matches' in lab.locator('#investigation-observation').inner_text()
            assert 'Stale publication: yes' in lab.locator('#investigation-observation').inner_text()
            assert 'freshness contract violated' in lab.locator('#investigation-observation').inner_text()
            assert 'A briefly publishes while B is pending' in lab.locator('#investigation-explanation').inner_text()
            lab.locator('#investigation-prediction').select_option('B')
            assert lab.locator('#investigation-output').is_hidden()
            lab.get_by_role('button',name='Run experiment').press('Enter')
            assert 'Prediction matched' in lab.locator('#investigation-status').inner_text()
            assert 'freshness contract violated' in lab.locator('#investigation-observation').inner_text()
            lab.locator('#investigation-order').select_option('reverse')
            assert lab.locator('#investigation-prediction').input_value()==''
            assert lab.locator('#investigation-output').is_hidden()
            lab.locator('#investigation-prediction').select_option('A')
            lab.get_by_role('button',name='Run experiment').press('Enter')
            assert 'violated' in lab.locator('#investigation-observation').inner_text()
            assert 'First run: predicted A, observed B' in lab.locator('#investigation-status').inner_text()
            assert lab.locator('#investigation-trace li').count()==4
            # Home resumes the persisted experiment, not the last visited lesson or a mastery score.
            page.goto('https://academy.test/#arc/practice')
            page.locator('#interactive').wait_for()
            page.goto('https://academy.test/#home')
            resume=page.locator('.home-investigation')
            resume.wait_for()
            assert resume.inner_text()=='Resume investigation · Reflect on trace'
            assert resume.get_attribute('href')=='#testing'
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            assert resume.bounding_box()['height']>=44
            resume.press('Enter')
            lab.wait_for(state='visible')
            assert 'violated' in lab.locator('#investigation-observation').inner_text()
            assert lab.locator('#investigation-prediction').input_value()=='A'
            assert native.is_visible()
            lab.locator('#investigation-reflection').fill('Serial updates can still be stale; test reverse order.')
            # Quota failure is not a saved reflection or a completed transfer prerequisite.
            page.evaluate("""()=>{
              window.originalSetItem=Storage.prototype.setItem;
              Storage.prototype.setItem=function(key,value){
                if(key==='uea-ios-v1')throw new DOMException('Synthetic quota rejection','QuotaExceededError');
                return window.originalSetItem.call(this,key,value);
              };
            }""")
            lab.locator('#investigation-save').press('Enter')
            assert 'Could not save reflection' in lab.locator('#investigation-save-status').inner_text()
            assert lab.locator('#investigation-reflection').input_value()=='Serial updates can still be stale; test reverse order.'
            assert lab.locator('#investigation-saved').is_hidden()
            assert lab.locator('#investigation-transfer').is_hidden()
            assert page.evaluate("!JSON.parse(localStorage.getItem('uea-ios-v1')).searchInvestigation.savedReflection")
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            assert page.evaluate('()=>{Storage.prototype.setItem=window.originalSetItem;return Storage.prototype.setItem===window.originalSetItem;}')
            lab.locator('#investigation-save').press('Enter')
            assert 'not graded evidence' in lab.locator('#investigation-save-status').inner_text()
            page.reload();lab.wait_for()
            assert lab.locator('#investigation-reflection').input_value()=='Serial updates can still be stale; test reverse order.'
            assert lab.locator('#investigation-transfer').is_visible()
            page.goto('https://academy.test/#home')
            resume.wait_for()
            assert resume.inner_text()=='Resume investigation · Try repeat query'
            resume.press('Enter')
            lab.wait_for(state='visible')
            assert lab.locator('#investigation-transfer').is_visible()
            # A saved explanation belongs to its tested attempt, not to the editor.
            lab.locator('#investigation-order').select_option('forward')
            assert lab.locator('#investigation-output').is_hidden()
            assert 'Serial updates can still be stale' in lab.locator('#investigation-saved').inner_text()
            assert 'B completes, then A' in lab.locator('#investigation-saved').inner_text()
            page.reload();lab.wait_for()
            assert 'Serial updates can still be stale' in lab.locator('#investigation-saved').inner_text()
            assert lab.locator('#investigation-output').is_hidden()
            lab.locator('#investigation-prediction').select_option('B')
            lab.get_by_role('button',name='Run experiment').press('Enter')
            assert 'First run: predicted A, observed B' in lab.locator('#investigation-status').inner_text()
            assert lab.locator('#investigation-reflection').input_value()==''
            assert 'Serial updates can still be stale' in lab.locator('#investigation-saved').inner_text()
            lab.locator('#investigation-order').select_option('reverse')
            lab.locator('#investigation-prediction').select_option('A')
            lab.get_by_role('button',name='Run experiment').press('Enter')
            lab.locator('#investigation-reflection').fill('Serial updates can still be stale; test reverse order.')
            lab.locator('#investigation-save').click()
            persisted=page.evaluate("localStorage.getItem('uea-ios-v1')")
            page.evaluate("""()=>{ window.originalSetItem=Storage.prototype.setItem;
              Storage.prototype.setItem=function(key,value){if(key==='uea-ios-v1')throw new DOMException('Synthetic quota rejection','QuotaExceededError');return window.originalSetItem.call(this,key,value);}; }""")
            lab.locator('#investigation-transfer').press('Enter')
            assert 'Could not start the transfer' in lab.locator('#investigation-save-status').inner_text()
            assert lab.locator('#investigation-trace').is_visible()
            assert 'Serial updates' in lab.locator('#investigation-saved').inner_text()
            assert lab.locator('#investigation-transfer').is_visible()
            assert page.evaluate("localStorage.getItem('uea-ios-v1')")==persisted
            page.evaluate('()=>{Storage.prototype.setItem=window.originalSetItem;}')
            lab.locator('#investigation-transfer').press('Enter')
            assert lab.locator('#investigation-saved').is_hidden()
            assert 'both search' in lab.locator('#investigation-stage').inner_text()
            assert 'Serial updates' in lab.locator('#investigation-prior').inner_text()
            lab.locator('#investigation-hypothesis').select_option('freshness')
            lab.locator('#investigation-order').select_option('reverse')
            lab.locator('#investigation-prediction').select_option('A')
            lab.get_by_role('button',name='Run experiment').click()
            assert 'Matching text cannot distinguish' in lab.locator('#investigation-explanation').inner_text()
            lab.locator('#investigation-reflection').fill('Same text is not a unique request identity.')
            lab.locator('#investigation-save').click()
            lab.locator('#investigation-policy').select_option('generation')
            assert 'Same text is not a unique request identity' in lab.locator('#investigation-saved').inner_text()
            assert 'Accept matching query text' in lab.locator('#investigation-saved').inner_text()
            assert 'Serial updates' in lab.locator('#investigation-prior').inner_text()
            page.reload();lab.wait_for()
            assert 'Serial updates' in lab.locator('#investigation-prior').inner_text()
            assert 'Same text is not a unique request identity' in lab.locator('#investigation-saved').inner_text()
            assert lab.locator('#investigation-output').is_hidden()
            lab.locator('#investigation-prediction').select_option('B')
            lab.get_by_role('button',name='Run experiment').press('Enter')
            assert 'contract met' in lab.locator('#investigation-observation').inner_text()
            assert 'Stale publication: no' in lab.locator('#investigation-observation').inner_text()
            assert 'ignore stale' in lab.locator('#investigation-trace li').last.inner_text()
            assert 'Same text is not a unique request identity' in lab.locator('#investigation-saved').inner_text()
            assert lab.locator('#investigation-reflection').input_value()==''
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            assert page.evaluate("JSON.parse(localStorage.getItem('uea-ios-v1')).testing.evidence")=='existing learner evidence'
            lab.locator('#investigation-order').select_option('forward')
            lab.locator('#investigation-prediction').select_option('B')
            lab.get_by_role('button',name='Run experiment').press('Enter')
            assert 'observed B · matches' in lab.locator('#investigation-observation').inner_text()
            assert 'Stale publication: no' in lab.locator('#investigation-observation').inner_text()
            assert 'freshness contract met' in lab.locator('#investigation-observation').inner_text()
            assert 'A is ignored while B is pending' in lab.locator('#investigation-explanation').inner_text()
            assert 'ignore stale' in lab.locator('#investigation-trace li').nth(2).inner_text()
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            if width in (390,1440):
                lab.locator('#investigation-output').scroll_into_view_if_needed()
                page.screenshot(path=str(evidence/f'investigation-trace-{width}-{theme}.png'))
            lab.get_by_role('link',name='Continue to assertion and mutation testing').click()
            page.locator('.testing-lab').wait_for(state='visible')
            page.go_back();lab.wait_for(state='visible')
            assert lab.locator('#investigation-observation').is_visible()
            persisted=page.evaluate("localStorage.getItem('uea-ios-v1')")
            page.evaluate("""()=>{ window.originalSetItem=Storage.prototype.setItem;
              Storage.prototype.setItem=function(key,value){if(key==='uea-ios-v1')throw new DOMException('Synthetic quota rejection','QuotaExceededError');return window.originalSetItem.call(this,key,value);}; }""")
            lab.locator('#investigation-reset').press('Enter')
            assert 'Could not reset the investigation' in lab.locator('#investigation-action-status').inner_text()
            assert lab.locator('#investigation-observation').is_visible()
            assert lab.locator('#investigation-prior').is_visible()
            assert page.evaluate("localStorage.getItem('uea-ios-v1')")==persisted
            page.evaluate('()=>{Storage.prototype.setItem=window.originalSetItem;}')
            lab.locator('#investigation-reset').press('Enter')
            assert lab.locator('#investigation-output').is_hidden()
            assert lab.locator('#investigation-saved').is_hidden()
            assert lab.locator('#investigation-prior').is_hidden()
            page.reload();lab.wait_for()
            assert lab.locator('#investigation-saved').is_hidden()
            assert lab.locator('#investigation-prior').is_hidden()
            page.goto('https://academy.test/#home')
            page.locator('.home-progress').wait_for()
            assert page.locator('.home-investigation').count()==0
            assert page.evaluate("JSON.parse(localStorage.getItem('uea-ios-v1')).testing.evidence")=='existing learner evidence'
            page.goto('https://academy.test/#testing')
            lab.wait_for(state='visible')
            if width in (390,1440):
                page.evaluate('window.scrollTo(0,0)')
                page.screenshot(path=str(evidence/f'investigation-after-{width}-{theme}.png'))
            # Contrast between text and soft background (opaque theme tokens).
            ratio=lab.locator('.investigation-context>div').first.evaluate(r"""el=>{
              const rgb=s=>s.match(/\d+(\.\d+)?/g).slice(0,3).map(Number).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
              const lum=s=>rgb(s).reduce((v,x,i)=>v+x*[.2126,.7152,.0722][i],0);
              const a=lum(getComputedStyle(el).color),b=lum(getComputedStyle(el).backgroundColor);
              return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
            }""")
            assert ratio>=4.5,ratio
            assert page.evaluate("matchMedia('(prefers-reduced-motion: reduce)').matches")
            page.goto('https://academy.test/#home')
            page.locator('a[href="#swift"]').press('Enter')
            page.locator('#revision-title').wait_for()
            saved=page.evaluate("localStorage.getItem('uea-ios-v1')")
            assert page.locator('#revision-topic option').count()==26
            page.goto('https://academy.test/#swift/access')
            page.get_by_role('heading',name='Access control',exact=True).wait_for()
            wallet=page.locator('[aria-label="Wallet client"]')
            assert wallet.is_hidden()
            page.locator('.revision-options button').first.press('Enter')
            check=wallet.get_by_role('button',name='Check client')
            selection=wallet.locator('#wallet-operation')
            prediction=wallet.locator('#wallet-guess')
            assert check.is_disabled() and check.bounding_box()['height']>=44
            prediction.select_option(label='60')
            check.press('Enter')
            assert 'Reconsider. Build fails.' in wallet.inner_text()
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            for action,answer in [('pending','Build fails'),('read','100'),('debit','60'),('over','100')]:
                selection.select_option(action)
                assert check.is_disabled() and wallet.locator('.wallet-review').is_hidden()
                prediction.select_option(label=answer)
                check.press('Enter')
                assert 'Correct.' in wallet.inner_text()
            assert 'guard rejects 120' in wallet.inner_text()
            wallet.locator('[aria-live]').scroll_into_view_if_needed()
            page.screenshot(path=str(evidence/f'wallet-{width}-{theme}.png'))
            page.locator('.revision-detail').get_by_role('button',name='Try again').press('Enter')
            assert wallet.is_hidden() and selection.input_value()=='write' and prediction.input_value()==''
            page.goto('https://academy.test/#swift')
            page.reload()
            page.get_by_role('heading',name='Access control',exact=True).wait_for()
            assert wallet.is_hidden() and page.evaluate("localStorage.getItem('uea-ios-v1')")==saved
            if width<1100:
                page.select_option('#revision-topic','dispatch')
            else:
                page.locator('.revision-tracks a[href="#swift/dispatch"]').press('Enter')
            page.wait_for_url('**/#swift/dispatch')
            page.get_by_role('heading',name='Protocol dispatch',exact=True).wait_for()
            detail=page.locator('.revision-detail')
            assert detail.is_hidden()
            case=page.locator('.system-example')
            assert case.is_hidden()
            wrong=page.get_by_role('button',name='S',exact=True)
            wrong.press('Enter')
            assert 'Reconsider' in page.locator('.revision .revision-options + [role=status]').inner_text()
            assert detail.is_visible()
            assert case.is_visible() and 'Standard' in case.inner_text()
            check=case.locator('summary')
            assert check.bounding_box()['height']>=44
            check.press('Enter')
            assert case.locator('details p').first.is_visible()
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            case.scroll_into_view_if_needed()
            page.screenshot(path=str(evidence/f'system-example-{width}-{theme}.png'))
            dispatch=page.locator('.dispatch-case')
            prediction=dispatch.get_by_role('button',name='Predict Business')
            assert prediction.bounding_box()['height']>=44
            assert dispatch.locator('.dispatch-review').is_hidden()
            prediction.press('Enter')
            assert 'Reconsider' in dispatch.inner_text()
            assert dispatch.locator('dd').all_text_contents()==['Business','Standard','Standard']
            dispatch.locator('#dispatch-contract').select_option('required')
            assert dispatch.locator('dd').count()==0
            prediction.press('Enter')
            assert 'Correct' in dispatch.inner_text()
            assert dispatch.locator('dd').all_text_contents()==['Business']*3
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            dispatch.locator('dl').scroll_into_view_if_needed()
            page.screenshot(path=str(evidence/f'dispatch-{width}-{theme}.png'))
            dispatch.locator('#dispatch-custom').select_option('default')
            dispatch.get_by_role('button',name='Predict Standard').press('Enter')
            assert dispatch.locator('dd').all_text_contents()==['Standard']*3
            detail.get_by_role('button',name='Try again').press('Enter')
            assert case.is_hidden()
            assert detail.is_hidden() and wrong.evaluate('e=>e===document.activeElement')
            page.get_by_role('button',name='P',exact=True).press('Enter')
            assert 'Correct' in page.locator('.revision .revision-options + [role=status]').inner_text()
            assert case.is_visible() and not case.locator('details').evaluate('el=>el.open')
            assert dispatch.locator('dd').count()==0 and dispatch.locator('#dispatch-contract').input_value()=='extension'
            assert dispatch.locator('#dispatch-custom').input_value()=='own'
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            page.goto('https://academy.test/#swift/group')
            page.get_by_role('heading',name='TaskGroup',exact=True).wait_for()
            page.reload()
            page.get_by_role('heading',name='TaskGroup',exact=True).wait_for()
            assert detail.is_hidden()
            page.goto('https://academy.test/#swift')
            page.get_by_role('heading',name='TaskGroup',exact=True).wait_for()
            assert page.evaluate("localStorage.getItem('uea-ios-v1')")==saved
            for button in page.locator('.revision-options button').all():
                assert button.bounding_box()['height']>=44
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            page.screenshot(path=str(evidence/f'swift-revision-{width}-{theme}.png'))
            page.goto('https://academy.test/#home')
            page.reload()
            resume_nav=page.locator('.home-revision')
            resume_nav.wait_for()
            assert 'Topic 19 of 26' in resume_nav.inner_text()
            current=resume_nav.get_by_role('link',name='Resume TaskGroup')
            following=resume_nav.get_by_role('link',name='Next Actor isolation')
            for jump in (current,following):
                assert jump.bounding_box()['height']>=44
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            current.focus()
            page.screenshot(path=str(evidence/f'revision-resume-{width}-{theme}.png'))
            current.press('Enter')
            page.wait_for_url('**/#swift/group')
            page.get_by_role('heading',name='TaskGroup',exact=True).wait_for()
            assert detail.is_hidden()
            page.goto('https://academy.test/#home')
            following.press('Enter')
            page.wait_for_url('**/#swift/actor')
            page.get_by_role('heading',name='Actor isolation',exact=True).wait_for()
            assert detail.is_hidden()
            assert page.evaluate("localStorage.getItem('uea-ios-v1')")==saved
            page.evaluate("localStorage.setItem('uea-ios-swift-revision-v1','removed-topic')")
            page.goto('https://academy.test/#home')
            page.locator('.home-shortcuts a[href="#swift"]').wait_for()
            assert resume_nav.count()==0
            for topic in ('group','cancel'):
                page.goto('https://academy.test/#swift/'+topic)
                page.wait_for_function("id=>document.querySelector('#revision-topic')?.value===id",arg=topic)
                race=page.locator('[aria-label="Receipt race"]')
                assert race.is_hidden()
                page.locator('.revision-options button').first.press('Enter')
                advance=race.locator('button')
                guess=race.locator('#race-guess')
                assert advance.is_disabled() and advance.bounding_box()['height']>=44
                guess.select_option('cancel')
                advance.press('Enter')
                assert 'Reconsider' in race.inner_text() and 'Loading' in race.inner_text()
                assert race.locator('.race-review').is_hidden()
                for _ in range(3):
                    advance.press('Enter')
                assert 'A finishes decoding' in race.inner_text() and 'screen now shows B' in race.inner_text()
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                race.locator('ol').scroll_into_view_if_needed()
                page.screenshot(path=str(evidence/f'race-{topic}-{width}-{theme}.png'))
                advance.press('Enter')
                assert guess.evaluate('e=>e===document.activeElement') and race.locator('ol').count()==0
                race.locator('#race-policy').select_option('check')
                assert advance.is_disabled() and race.locator('.race-review').is_hidden()
                guess.select_option('exit')
                for _ in range(3):
                    advance.press('Enter')
                assert 'Correct.' in race.inner_text() and 'skips decoding' in race.inner_text()
                assert 'screen now shows B' in race.inner_text()
                detail.get_by_role('button',name='Try again').press('Enter')
                assert race.is_hidden() and guess.input_value()==''
                assert page.evaluate("localStorage.getItem('uea-ios-v1')")==saved
            page.goto('https://academy.test/#swift/group')
            page.get_by_role('heading',name='TaskGroup',exact=True).wait_for()
            page.keyboard.press('Control+k')
            search=page.locator('#search')
            search.fill('protocol disp')
            target=page.locator('#nav .search-revision[href="#swift/dispatch"]')
            target.wait_for()
            assert target.locator('strong').inner_text()=='Protocol dispatch'
            assert target.bounding_box()['height']>=44
            links=page.locator('#nav .search-group a')
            for _ in range(links.count()):
                page.keyboard.press('ArrowDown')
                if target.evaluate('e=>e===document.activeElement'):
                    break
            assert target.evaluate('e=>e===document.activeElement')
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            page.screenshot(path=str(evidence/f'revision-search-{width}-{theme}.png'))
            page.keyboard.press('Enter')
            page.wait_for_url('**/#swift/dispatch')
            page.get_by_role('heading',name='Protocol dispatch',exact=True).wait_for()
            assert detail.is_hidden()
            page.reload()
            page.get_by_role('heading',name='Protocol dispatch',exact=True).wait_for()
            assert detail.is_hidden()
            assert page.evaluate("localStorage.getItem('uea-ios-v1')")==saved
            for route in ('closure','escape'):
                page.goto('https://academy.test/#swift/'+route)
                page.locator('#cap-mode').wait_for(state='attached')
                assert detail.is_hidden()
                page.locator('.revision-options button').first.press('Enter')
                case=page.locator('[aria-label="Receipt callback"]')
                run=case.get_by_role('button',name='Replay export')
                guess=case.locator('#cap-guess')
                assert run.is_disabled() and run.bounding_box()['height']>=44
                guess.select_option(label='₹100')
                assert run.is_visible() and run.is_enabled()
                run.press('Enter')
                assert 'Reconsider' in case.inner_text() and 'Receipts sent · ₹150' in case.inner_text()
                case.locator('#cap-mode').select_option('snapshot')
                assert run.is_disabled() and case.locator('ol').count()==0
                guess.select_option(label='₹100')
                assert run.is_visible() and run.is_enabled()
                run.press('Enter')
                assert 'Correct' in case.inner_text() and 'Receipts sent · ₹100' in case.inner_text()
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                case.locator('ol').scroll_into_view_if_needed()
                page.screenshot(path=str(evidence/f'callback-{route}-{width}-{theme}.png'))
                case.locator('#cap-end').select_option('cancel')
                guess.select_option(label='None')
                run.press('Enter')
                assert 'Correct' in case.inner_text() and 'Receipts sent · None' in case.inner_text()
                detail.get_by_role('button',name='Try again').press('Enter')
                assert detail.is_hidden() and guess.input_value()==''
                assert page.evaluate("localStorage.getItem('uea-ios-v1')")==saved
            page.goto('https://academy.test/#swift/await')
            page.get_by_role('heading',name='async/await',exact=True).wait_for()
            experiment=page.locator('.revision-practice')
            assert experiment.is_hidden()
            page.locator('.revision-options button').first.press('Enter')
            replay=experiment.get_by_role('button',name='Replay replies')
            answer=experiment.locator('#switch-guess')
            assert replay.is_disabled() and replay.bounding_box()['height']>=44
            answer.select_option('no')
            replay.press('Enter')
            assert 'Reconsider' in experiment.inner_text()
            assert 'B shows ₹80' in experiment.locator('li').last.inner_text()
            experiment.locator('#switch-route').select_option('A')
            experiment.locator('#switch-order').select_option('old')
            experiment.locator('#switch-policy').select_option('account')
            assert replay.is_disabled() and experiment.locator('li').count()==0
            answer.select_option('yes')
            replay.press('Enter')
            assert 'earlier mistake' in experiment.inner_text()
            experiment.locator('#switch-policy').select_option('request')
            answer.select_option('no')
            replay.press('Enter')
            assert 'Correct' in experiment.inner_text()
            assert 'Loading' in experiment.locator('li').nth(1).inner_text()
            assert 'A shows ₹25' in experiment.locator('li').last.inner_text()
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            experiment.locator('ol').scroll_into_view_if_needed()
            page.screenshot(path=str(evidence/f'account-switch-{width}-{theme}.png'))
            outcome=experiment.locator('#switch-outcome')
            experiment.locator('#switch-policy').select_option('successOnly')
            for finish,tile in [('timeout','Retry'),('cancel','Idle')]:
                outcome.select_option(finish)
                assert replay.is_disabled() and experiment.locator('li').count()==0
                answer.select_option('no')
                replay.press('Enter')
                assert 'Reconsider' in experiment.inner_text()
                assert tile in experiment.locator('li').nth(1).inner_text()
            experiment.locator('#switch-order').select_option('new')
            experiment.locator('#switch-policy').select_option('request')
            answer.select_option('no')
            replay.press('Enter')
            assert 'Correct' in experiment.inner_text()
            assert 'ignored → A shows ₹25' in experiment.locator('li').last.inner_text()
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            page.screenshot(path=str(evidence/f'cancel-switch-{width}-{theme}.png'))
            detail.get_by_role('button',name='Try again').press('Enter')
            assert experiment.is_hidden() and answer.input_value()=='' and outcome.input_value()=='success'
            assert page.evaluate("localStorage.getItem('uea-ios-v1')")==saved
            page.goto('https://academy.test/#swift/objc')
            page.get_by_role('heading',name='Objective-C interoperability',exact=True).wait_for()
            bridge=page.locator('[aria-label="Receipt bridge"]')
            assert bridge.is_hidden()
            page.locator('.revision-options button').first.press('Enter')
            build=bridge.get_by_role('button',name='Trace build')
            variant=bridge.locator('#bridge-case')
            guess=bridge.locator('#bridge-guess')
            assert build.is_disabled() and build.bounding_box()['height']>=44
            guess.select_option(label='Shows 50%')
            build.press('Enter')
            assert 'Reconsider. Client compile fails' in bridge.inner_text()
            for mode,expected in [('valid','Shows 50%'),('struct','Swift export fails'),('range','Shows Invalid')]:
                variant.select_option(mode)
                assert build.is_disabled() and bridge.locator('.bridge-review').is_hidden()
                guess.select_option(label=expected)
                build.press('Enter')
                assert 'Correct. '+expected in bridge.inner_text()
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            assert 'labelForPercent:101' in bridge.inner_text()
            bridge.locator('[aria-live]').scroll_into_view_if_needed()
            page.screenshot(path=str(evidence/f'bridge-{width}-{theme}.png'))
            detail.get_by_role('button',name='Try again').press('Enter')
            assert bridge.is_hidden() and variant.input_value()=='stale' and guess.input_value()==''
            page.goto('https://academy.test/#swift')
            page.reload()
            page.get_by_role('heading',name='Objective-C interoperability',exact=True).wait_for()
            assert bridge.is_hidden() and page.evaluate("localStorage.getItem('uea-ios-v1')")==saved
            page.goto('https://academy.test/#swift/value')
            practice=page.locator('.revision-practice')
            page.get_by_role('heading',name='Value vs reference types',exact=True).wait_for()
            assert practice.is_hidden()
            page.locator('.revision-options button').first.press('Enter')
            prediction=practice.get_by_role('button',name='Predict 1250')
            assert prediction.bounding_box()['height']>=44
            prediction.press('Enter')
            trace=practice.locator('.amount-result')
            assert 'Reconsider. Signed [1300]' in trace.inner_text()
            assert practice.get_by_label("Change the first draft row").is_visible()
            practice.locator('select').select_option('replace')
            assert not trace.inner_text() and practice.locator('.snapshot-native').is_hidden()
            prediction.press('Enter')
            assert 'Correct. Signed [1250]' in trace.inner_text()
            refund=practice.get_by_role('region',name='Refund experiment')
            assert refund.locator('table').is_hidden()
            mira=refund.get_by_role('button',name='Predict Mira')
            mira.press('Enter')
            assert 'Reconsider' in refund.locator('[aria-live]').inner_text()
            assert refund.locator('tbody tr:visible').count()==1
            toggle=refund.get_by_role('checkbox')
            toggle.press('Space')
            assert toggle.is_checked() and not refund.locator('[aria-live]').inner_text()
            mira.press('Enter')
            assert 'Correct' in refund.locator('[aria-live]').inner_text()
            assert refund.locator('tbody tr:visible').count()==2
            assert refund.locator('tbody td').all_text_contents()==['1250 · Noor','1300 · Noor','1250 · Mira','1300 · Noor']
            refund.locator('table').scroll_into_view_if_needed()
            page.screenshot(path=str(evidence/f'refund-{width}-{theme}.png'))
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            page.screenshot(path=str(evidence/f'snapshot-{width}-{theme}.png'))
            detail.get_by_role('button',name='Try again').press('Enter')
            assert practice.is_hidden()
            page.locator('.revision-options button').first.press('Enter')
            assert not trace.inner_text() and practice.locator('select').input_value()=='edit'
            prediction.press('Enter')
            assert not toggle.is_checked() and refund.locator('table').is_hidden()
            page.goto('https://academy.test/#swift')
            page.get_by_role('heading',name='Value vs reference types',exact=True).wait_for()
            assert page.evaluate("localStorage.getItem('uea-ios-v1')")==saved
            for history_topic in ('errors','di'):
                page.goto('https://academy.test/#swift/'+history_topic)
                page.wait_for_function("id=>document.querySelector('#revision-topic')?.value===id",arg=history_topic)
                case=page.locator('[aria-label="History experiment"]')
                assert case.is_hidden()
                page.locator('.revision-options button').first.press('Enter')
                play=case.get_by_role('button',name='Run history read')
                answer=case.locator('#hist-guess')
                assert play.is_disabled() and play.bounding_box()['height']>=44
                answer.select_option(label='ID 17')
                play.press('Enter')
                assert 'Reconsider' in case.inner_text() and 'Screen · Empty' in case.inner_text()
                case.locator('#hist-policy').select_option('mapped')
                assert play.is_disabled() and case.locator('.history-review').is_hidden()
                answer.select_option(label='ID 17')
                play.press('Enter')
                assert 'Correct' in case.inner_text() and 'Read 2 · [17]' in case.inner_text()
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                case.locator('ol').scroll_into_view_if_needed()
                page.screenshot(path=str(evidence/f'history-{history_topic}-{width}-{theme}.png'))
                case.locator('#hist-input').select_option('malformed')
                answer.select_option(label='Format error')
                play.press('Enter')
                assert 'Correct' in case.inner_text() and 'Read 2' not in case.inner_text()
                detail.get_by_role('button',name='Try again').press('Enter')
                assert case.is_hidden() and answer.input_value()==''
                page.goto('https://academy.test/#swift')
                page.wait_for_function("id=>document.querySelector('#revision-topic')?.value===id",arg=history_topic)
                assert detail.is_hidden() and page.evaluate("localStorage.getItem('uea-ios-v1')")==saved
            page.goto('https://academy.test/#swift/optional')
            page.get_by_role('heading',name='Optionals and binding',exact=True).wait_for()
            lab=page.locator('.balance-case')
            assert lab.is_hidden()
            page.locator('.revision-options button').first.press('Enter')
            release=lab.get_by_role('button',name='Release reply')
            guess=lab.get_by_label('Predict the final tile')
            event=lab.get_by_label('Choose a reply')
            assert release.is_disabled() and release.bounding_box()['height']>=44
            assert lab.locator('.balance-review').is_hidden()
            guess.select_option('₹0')
            release.press('Enter')
            assert 'Reconsider' in lab.locator('.first-load-trace').inner_text()
            assert lab.locator('#balance-result').inner_text()=='Unavailable'
            for key,expected in [('zero','₹0'),('debit','−₹25'),('failure','Retry')]:
                event.select_option(key)
                assert release.is_disabled() and lab.locator('.balance-review').is_hidden()
                guess.select_option(expected)
                release.press('Enter')
                assert lab.locator('#balance-result').inner_text()==expected
                assert 'Correct' in lab.locator('.first-load-trace').inner_text()
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            lab.locator('.first-load-trace').scroll_into_view_if_needed()
            page.screenshot(path=str(evidence/f'balance-{width}-{theme}.png'))
            cache=lab.locator('.refresh-case')
            advance=cache.get_by_role('button',name='Advance one minute')
            predict=cache.get_by_label('Tile after one minute')
            assert advance.is_disabled() and advance.bounding_box()['height']>=44
            predict.select_option('cached')
            advance.press('Enter')
            assert 'Reconsider' in cache.inner_text()
            assert cache.locator('strong').last.inner_text()=='Retry only'
            cache.get_by_label('Refresh starts').select_option('3')
            assert advance.is_disabled() and cache.locator('strong').last.inner_text()=='Waiting'
            for outcome,choice,expected in [('timeout','cached','₹80'),('zero','zero','₹0'),('nil','unavailable','Unavailable')]:
                cache.get_by_label('Refresh outcome').select_option(outcome)
                predict.select_option(choice)
                advance.press('Enter')
                assert 'Correct' in cache.inner_text() and expected in cache.locator('strong').last.inner_text()
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            cache.locator('.balance-trace').scroll_into_view_if_needed()
            page.screenshot(path=str(evidence/f'cached-balance-{width}-{theme}.png'))
            detail.get_by_role('button',name='Try again').press('Enter')
            page.locator('.revision-options button').first.press('Enter')
            assert event.input_value()=='missing' and release.is_disabled()
            assert cache.is_hidden() and predict.input_value()==''
            page.reload()
            page.get_by_role('heading',name='Optionals and binding',exact=True).wait_for()
            assert lab.is_hidden() and page.evaluate("localStorage.getItem('uea-ios-v1')")==saved
            page.goto('https://academy.test/#swift/generic')
            page.get_by_role('heading',name='Generics',exact=True).wait_for()
            importer=page.locator('.revision-practice')
            assert importer.is_hidden()
            page.locator('.revision-options button').first.press('Enter')
            run_import=importer.get_by_role('button',name='Run import')
            predict_import=importer.locator('#import-guess')
            assert run_import.is_disabled() and run_import.bounding_box()['height']>=44
            predict_import.select_option('decode')
            run_import.press('Enter')
            assert 'Reconsider' in importer.inner_text() and 'Rows attempted · 0' in importer.inner_text()
            importer.locator('#import-writer').select_option('Receipt')
            assert run_import.is_disabled() and importer.locator('.balance-review').is_hidden()
            predict_import.select_option('decode')
            run_import.press('Enter')
            assert 'Correct' in importer.inner_text() and 'Saved IDs · none' in importer.inner_text()
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            importer.locator('#import-row').select_option('42')
            predict_import.select_option('write')
            run_import.press('Enter')
            assert 'Saved IDs · 17, 42' in importer.inner_text()
            importer.locator('ol').scroll_into_view_if_needed()
            page.screenshot(path=str(evidence/f'import-{width}-{theme}.png'))
            importer.locator('a[href="#swift/associated"]').press('Enter')
            page.get_by_role('heading',name='Associated types',exact=True).wait_for()
            assert importer.is_hidden()
            page.locator('.revision-options button').first.press('Enter')
            assert run_import.is_disabled()
            detail.get_by_role('button',name='Try again').press('Enter')
            assert importer.is_hidden() and page.evaluate("localStorage.getItem('uea-ios-v1')")==saved
            page.close()
    if baseline.is_dir():
        for width in (390,1440):
            for theme in ('light','dark'):
                page=browser.new_page(viewport={'width':width,'height':844},color_scheme=theme)
                route_site(page,baseline)
                page.goto('https://academy.test/#testing')
                page.locator('.lesson-reading').first.wait_for()
                page.evaluate('(t)=>document.documentElement.dataset.theme=t',theme)
                page.screenshot(path=str(evidence/f'investigation-before-{width}-{theme}.png'))
                page.close()
    for width in (320,390,768,1440):
        for theme in ('light','dark'):
            page=browser.new_page(viewport={'width':width,'height':844},color_scheme=theme,reduced_motion='reduce')
            page.on('pageerror',lambda e: errors.append(str(e)))
            route_site(page,root/'site')
            page.goto('https://academy.test/#swift/continuation')
            page.get_by_role('heading',name='Continuations',exact=True).wait_for()
            page.evaluate('(t)=>document.documentElement.dataset.theme=t',theme)
            page.evaluate("localStorage.setItem('uea-ios-v1',JSON.stringify({testing:{evidence:'preserve'}}))")
            saved=page.evaluate("localStorage.getItem('uea-ios-v1')")
            bridge=page.locator('[aria-label="Balance callback replay"]')
            assert bridge.is_hidden()
            page.locator('.revision-options button').first.press('Enter')
            run=bridge.locator('button')
            answer=bridge.locator('#bridge-prediction')
            assert run.is_disabled() and run.bounding_box()['height']>=44
            answer.select_option('timeout')
            run.press('Enter')
            assert 'Reconsider. A second resume' in bridge.inner_text()
            bridge.locator('#bridge-rule').select_option('gate')
            assert run.is_disabled() and bridge.locator('.completion-review').is_hidden()
            for order,guess in [('timeout','timeout'),('duplicate','success'),('quiet','cancel'),('early','cancel')]:
                bridge.locator('#bridge-order').select_option(order)
                answer.select_option(guess)
                run.press('Enter')
                assert 'Correct.' in bridge.inner_text()
                assert bridge.locator('li').filter(has_text='resume once').count()==1
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            assert 'Remember cancellation' in bridge.inner_text()
            bridge.locator('ol').scroll_into_view_if_needed()
            page.screenshot(path=str(evidence/f'continuation-{width}-{theme}.png'))
            page.locator('.revision-detail').get_by_role('button',name='Try again').press('Enter')
            assert bridge.is_hidden() and answer.input_value()==''
            page.goto('https://academy.test/#swift')
            page.reload()
            page.get_by_role('heading',name='Continuations',exact=True).wait_for()
            assert bridge.is_hidden() and page.evaluate("localStorage.getItem('uea-ios-v1')")==saved
            page.close()
    assert not errors,errors
    browser.close()
print('PASS: investigation prediction, counterexample, retry, reflection, repeat-query transfer, deep links, history, reload, evidence isolation, focus/contrast/touch/overflow/reduced motion at eight viewport/theme combinations')
