import sys
from playwright.sync_api import sync_playwright
w=int(sys.argv[1]); h=int(sys.argv[2]); tag=sys.argv[3]
def board(pg): return len(pg.query_selector_all('.match-field .tcg-card'))
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':w,'height':h},has_touch=True)
    pg=ctx.new_page(); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('http://localhost:8123/#/play'); pg.reload(); pg.wait_for_timeout(800)
    pg.click('text=Begin'); pg.wait_for_timeout(1500)
    for _ in range(80):
        if pg.query_selector('text=End turn') and pg.query_selector('.match-hand .tcg-card:not(.dimmed)'): break
        et=pg.query_selector('text=End turn')
        if et and not pg.query_selector('.match-hand .tcg-card:not(.dimmed)'):
            try: et.click(timeout=500)
            except Exception: pass
        pg.wait_for_timeout(700)
    n0=board(pg); sel='.match-hand .tcg-card:not(.dimmed)'
    name=pg.query_selector(sel).get_attribute('aria-label')[:34]
    pg.tap(sel); pg.wait_for_timeout(500)
    print('after 1st tap: play button visible =', pg.query_selector('.match-play-btn') is not None, '| stack:', pg.inner_text('.match-rift')[:40].replace('\n',' '))
    pg.screenshot(path=f'/tmp/{tag}_armed.png')
    nb=board(pg); hb=len(pg.query_selector_all('.match-hand .tcg-card'))
    pg.tap('.match-hand .tcg-card:not(.dimmed)'); pg.wait_for_timeout(800)
    print('board',nb,'->',board(pg),'| hand',hb,'->',len(pg.query_selector_all('.match-hand .tcg-card')))
    print('after 2nd tap: stack/targeting =', pg.inner_text('.match-rift')[:50].replace('\n',' '), '| banner:', (pg.query_selector('text=/Cast /') is not None))
    pg.wait_for_timeout(800)
    # long-press a remaining hand card
    c2=pg.query_selector('.match-hand .tcg-card')
    if c2:
        box=c2.bounding_box(); x=box['x']+box['width']/2; y=box['y']+box['height']/2
        pg.mouse.move(x,y); pg.mouse.down(); pg.wait_for_timeout(900); pg.mouse.up(); pg.wait_for_timeout(600)
        pg.screenshot(path=f'/tmp/{tag}_inspect.png')
        print('inspector dialog open:', pg.query_selector('[role=dialog]') is not None)
    print('errors',errs[:3]); b.close()
