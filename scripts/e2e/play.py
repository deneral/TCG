import sys
from playwright.sync_api import sync_playwright
w=int(sys.argv[1]); h=int(sys.argv[2]); tag=sys.argv[3]; turns=int(sys.argv[4]) if len(sys.argv)>4 else 6
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':w,'height':h},has_touch=True)
    pg=ctx.new_page(); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.goto('http://localhost:8123/#/play'); pg.reload(); pg.wait_for_timeout(800)
    pg.click('text=Begin'); pg.wait_for_timeout(1500)
    pg.screenshot(path=f'/tmp/{tag}_m0.png')
    for t in range(turns):
        # play any affordable creature/permanent in hand
        for _ in range(4):
            cards=pg.query_selector_all('.match-hand [role=button], .match-hand button')
            played=False
            for c in cards:
                cls=c.get_attribute('class') or ''
                if 'playable' in cls or 'card-playable' in cls:
                    try: c.click(timeout=800); pg.wait_for_timeout(250); played=True; break
                    except Exception: pass
            if not played: break
        btn=pg.query_selector('text=End turn')
        if btn: 
            try: btn.click(timeout=800)
            except Exception: pass
        pg.wait_for_timeout(2500)
    pg.screenshot(path=f'/tmp/{tag}_mid.png')
    over=pg.evaluate('document.documentElement.scrollWidth - window.innerWidth'); print('overflow',over)
    print('errors',errs[:3]); b.close()
