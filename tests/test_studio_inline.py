"""Offline DOM regression: Chromium renders exact CSS and app sources with local fetch/storage fixtures.
Does not test real HTTP/module transport or browser-origin storage across reloads.
"""
import json,re,os
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]/'site'
html=(root/'index.html').read_text()
html=re.sub(r'<link rel="stylesheet" href="([^"]+)">',lambda m:'<style>'+ (root/m[1]).read_text()+'</style>',html)
html=re.sub(r'<script type="module" src="[^"]+"></script>','',html)
js='\n'.join((root/'platform'/f).read_text() for f in ['engine.js','studio.js','ownership.js','copy-on-write.js','app.js'])
js=re.sub(r'^import .*?;\n','',js,flags=re.M);js=re.sub(r'^export ','',js,flags=re.M)
data=json.loads((root/'content/ios.json').read_text())
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
 for width in (320,390,768,1440):
  page=b.new_page(viewport={'width':width,'height':850},color_scheme='light',reduced_motion='reduce');errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.set_content(html)
  page.evaluate('data=>{const store=new Map();Object.defineProperty(window,"localStorage",{value:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}});window.fetch=async()=>({ok:true,json:async()=>data});}',data)
  page.evaluate('(async()=>{'+js+'})()')
  page.get_by_role('heading',name='iOS Engineering Academy').wait_for()
  def fit():
   assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),(width,page.evaluate("[innerWidth,document.documentElement.scrollWidth,document.body.scrollWidth,document.querySelector('pre')?.getBoundingClientRect().width,document.querySelector('pre')?.scrollWidth]"),page.evaluate("[...document.querySelectorAll('*')].filter(e=>e.scrollWidth>e.clientWidth+1 && e.clientWidth>0).map(e=>[e.tagName,e.className,e.getBoundingClientRect().right,e.scrollWidth,e.clientWidth,getComputedStyle(e).overflowX]).slice(0,12)"))
  fit(); mobile=width<=760
  if mobile:
   assert not page.locator('#role').is_visible();page.locator('#curriculum-toggle').focus();page.keyboard.press('Enter');assert page.locator('#role').is_visible()
  page.select_option('#role','architect');page.get_by_role('heading',name='Systems Architect path').wait_for()
  page.fill('#search','ARC');assert page.locator('#nav').get_by_text('ARC and closure ownership',exact=True).is_visible();page.fill('#search','')
  page.locator('.hero .action-primary').click();page.get_by_role('heading',name='Swift values and money').wait_for();fit()
  if mobile: assert not page.locator('#role').is_visible()
  page.get_by_role('button',name='Practice',exact=True).click();page.select_option('#scenario','conflict');page.click('#run');assert 'conflict' in page.locator('#result').inner_text();fit()
  page.get_by_role('button',name='Analyze',exact=True).click();page.locator('[data-choice="1"]').click();assert 'Correct' in page.locator('#feedback').inner_text()
  page.get_by_role('button',name='Demonstrate',exact=True).click();page.fill('#evidence','test evidence');page.click('#record');assert page.evaluate("JSON.parse(localStorage.getItem('uea-ios-v1')).values.evidence")=='test evidence';fit()
  page.locator('.primary-nav a[href="#home"]').click();assert 'Resume learning' in page.locator('.hero .action-primary').inner_text()
  page.locator('.primary-nav a[href="#playground"]').click();page.get_by_role('heading',name='Interactive playground').wait_for();fit()
  page.locator('.primary-nav a[href="#interview"]').click();page.get_by_role('heading',name='Interview preparation').wait_for();fit()
  page.click('#theme');assert page.locator('html').get_attribute('data-theme')=='dark';assert page.evaluate("localStorage.getItem('uea-theme')")=='dark';fit()
  page.locator('.primary-nav a[href="#home"]').click();page.locator('.hero .action-primary').click();page.get_by_role('button',name='Demonstrate',exact=True).click();assert page.locator('#evidence').input_value()=='test evidence'
  page.evaluate("location.hash='incidents'");page.get_by_role('heading',name='Incident studio').wait_for();page.locator('[data-incident="0"][data-answer="1"]').click();assert 'Correct' in page.locator('#incident-0').inner_text()
  assert not errors,errors
  page.locator('.primary-nav a[href="#home"]').click();page.click('#theme');page.evaluate('window.scrollTo(0,0)');page.screenshot(path=f'/mnt/data/ios-studio-{width}.png') if os.environ.get('STUDIO_SCREENSHOTS') else None;page.close();print(f'PASS {width}px: layout, curriculum/search, role, section navigation, replay, quiz, evidence fixture, resume, playground, interview, theme, incidents')
 b.close()
