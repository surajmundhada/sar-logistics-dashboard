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
            assert '200 jobs' in page.locator('.exceptions').inner_text()
            assert not page.locator('#quality-report').count()
            def visit(view):
                page.locator('nav a[href="#'+view+'"]').click()
                page.wait_for_selector('nav a[href="#'+view+'"][aria-current=page]',state='attached',timeout=3000)
            visit('salespeople')
            assert page.locator('tbody tr').count()==24
            page.locator('.ranking button').last.click()
            assert 'gross profit' in page.locator('#content h2').inner_text()
            assert 'Gross profit (GP)' in page.locator('#content').inner_text()
            for width in (1440,390):
                page.set_viewport_size(dict(width=width,height=950))
                for theme in ['Dark','Light']:
                    page.get_by_label(theme+' theme').click()
                    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                    assert page.locator('.ranking').bounding_box()['y'] < page.locator('table').bounding_box()['y']
                page.set_viewport_size(dict(width=1440,height=950))
            visit('performance')
            assert page.locator('.ranking button').first.get_attribute('aria-pressed')=='true'
            visit('branches')
            assert page.locator('tbody tr').count()>0
            visit('exceptions')
            assert page.locator('tbody tr').count()==200
            visit('overview')
            page.locator('.filters select').first.select_option('Sep')
            assert page.locator('.metrics .big').nth(3).inner_text()=='480'
            visit('data')
            page.reload()
            assert page.locator('h1').inner_text()=='Data quality'
            assert not page.locator('.filters').is_visible()
            assert not page.locator('.metrics,.ranking').count()
            assert '1328' in page.locator('#quality-report table').first.inner_text()
            page.set_viewport_size(dict(width=390,height=900))
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            page.set_viewport_size(dict(width=1440,height=950))
            visit('overview')
            page.locator('.filters select').first.select_option('Sep')
            visit('data')
            page.go_back()
            page.wait_for_selector('.metrics')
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
