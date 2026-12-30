from pathlib import Path
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--disable-gpu'])
    page=b.new_page(viewport=dict(width=1440,height=950))
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    for name in ['lead','sales','login']:
        page.goto(Path('private/'+name+'.html').resolve().as_uri())
        assert not errors,errors
        if name=='lead':
            assert page.locator('.metrics .big').all_text_contents()==['₹34.39 Cr','₹5.24 Cr','15.23%','1,328','42.97 days'],page.locator('.metrics .big').all_text_contents()
            assert page.locator('#salespeople tbody tr').count()==24
            assert '200 jobs' in page.locator('#exceptions').inner_text()
            page.locator('#salespeople button').click()
            assert 'gross profit' in page.locator('#salespeople h2').inner_text()
            page.locator('.filters select').first.select_option('Sep')
            assert page.locator('.metrics .big').nth(3).inner_text()=='480'
            page.locator('.filters button').click()
            assert page.locator('.metrics .big').nth(3).inner_text()=='1,328'
        if name=='sales':
            assert page.locator('.entry').count()==1
            assert 'Demo <test>' in page.locator('body').inner_text()
            assert not page.locator('#payload').count()
        for width in (1440,390):
            page.set_viewport_size(dict(width=width,height=950))
            page.wait_for_timeout(350)
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(name,width)
            if width==1440:page.screenshot(path='private/'+name+'.png')
        assert not errors,errors
        print('PASS',name)
    b.close()
