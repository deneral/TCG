from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':1180,'height':820},has_touch=True); pg=ctx.new_page()
    bad=[]; errs=[]
    pg.on('response',lambda r: bad.append((r.status,r.url)) if r.status>=400 else None)
    pg.on('pageerror',lambda e: errs.append(str(e)))
    base='http://localhost:8124/echoes-of-eternity/'
    pg.goto(base); pg.wait_for_timeout(1200)
    print('menu title:',pg.inner_text('h1'))
    fonts=pg.evaluate("document.fonts.check('16px Cinzel') && document.fonts.check('16px \"Source Serif 4\"') && document.fonts.check('16px Inter')"); print('fonts loaded:',fonts)
    pg.goto(base+'#/settings'); pg.reload(); pg.wait_for_timeout(700); print('settings direct+refresh:',pg.inner_text('.screen-title .display'))
    pg.goto(base+'catalog/'); pg.reload(); pg.wait_for_timeout(1200); print('catalog direct+refresh:',pg.inner_text('.screen-title .display'))
    pg.goto(base+'lab/'); pg.wait_for_timeout(800); print('lab status ok:', pg.title()[:30])
    pg.goto(base+'#/builder/new'); pg.reload(); pg.wait_for_timeout(700); print('builder direct:',pg.inner_text('.screen-title .display'))
    print('failed requests:',bad[:6]); print('page errors:',errs[:3]); b.close()
