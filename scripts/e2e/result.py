import sys
from playwright.sync_api import sync_playwright
w=int(sys.argv[1]); h=int(sys.argv[2]); tag=sys.argv[3]
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':w,'height':h},has_touch=True)
    pg=ctx.new_page(); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('http://localhost:8123/#/play'); pg.reload(); pg.wait_for_timeout(800)
    pg.click('text=Begin'); pg.wait_for_timeout(1500)
    pg.click('text=Menu'); pg.wait_for_timeout(300); pg.screenshot(path=f'/tmp/{tag}_menu.png')
    pg.click('.match-menu >> text=Concede'); pg.wait_for_timeout(400); pg.screenshot(path=f'/tmp/{tag}_confirm.png')
    btns=[x.inner_text() for x in pg.query_selector_all('button')]; print(btns[:14])
    pg.click('button:has-text("Concede") >> nth=-1')
    pg.wait_for_timeout(1000); pg.screenshot(path=f'/tmp/{tag}_result.png')
    pg.goto('http://localhost:8123/#/settings'); pg.reload(); pg.wait_for_timeout(800)
    print('history persisted text:', pg.inner_text('text=/duels? recorded/'))
    print('errors',errs[:3]); b.close()
