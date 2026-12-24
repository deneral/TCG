import sys
from playwright.sync_api import sync_playwright
w=int(sys.argv[1]); h=int(sys.argv[2]); tag=sys.argv[3]; pages=sys.argv[4].split(',')
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':w,'height':h},has_touch=True)
    pg=ctx.new_page(); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    for name in pages:
        pg.goto('http://localhost:8123/#/'+name if name!='menu' else 'http://localhost:8123/#/'); pg.reload(); pg.wait_for_timeout(900)
        over=pg.evaluate('document.documentElement.scrollWidth - window.innerWidth')
        pg.screenshot(path=f'/tmp/{tag}_{name.replace("/","_")}.png')
        print(name,'hscroll-overflow',over)
    print('errors',errs[:4]); b.close()
