import sys
from playwright.sync_api import sync_playwright
w=int(sys.argv[1]); h=int(sys.argv[2]); tag=sys.argv[3]
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':w,'height':h},has_touch=True)
    pg=ctx.new_page(); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('http://localhost:8123/catalog/'); pg.wait_for_timeout(1500)
    pg.screenshot(path=f'/tmp/{tag}_catalog.png'); print('overflow',pg.evaluate('document.documentElement.scrollWidth-window.innerWidth'),'errors',errs[:3]); b.close()
