from playwright.sync_api import sync_playwright
sizes=[(1024,768),(1194,834),(1366,1024),(768,1024),(834,1194),(1024,1366)]
routes=['','play','decks','settings','builder/new','catalog']
with sync_playwright() as p:
    b=p.chromium.launch()
    for (w,h) in sizes:
        ctx=b.new_context(viewport={'width':w,'height':h},has_touch=True); pg=ctx.new_page(); errs=[]
        pg.on('pageerror',lambda e: errs.append(str(e)))
        res=[]
        for r in routes:
            url='http://localhost:8123/catalog/' if r=='catalog' else f'http://localhost:8123/#/{r}'
            pg.goto(url); pg.reload(); pg.wait_for_timeout(500)
            ov=pg.evaluate('document.documentElement.scrollWidth-window.innerWidth')
            small=pg.evaluate("""()=>[...document.querySelectorAll('button,a,input,select,[role=button]')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&(r.height<40)&&getComputedStyle(e).visibility!=='hidden'}).length""")
            res.append(f'{r or "menu"}:ov{ov}/small{small}')
        # match
        pg.goto('http://localhost:8123/#/play'); pg.reload(); pg.wait_for_timeout(500); pg.click('text=Begin'); pg.wait_for_timeout(1200)
        ov=pg.evaluate('document.documentElement.scrollWidth-window.innerWidth')
        clip=pg.evaluate("""()=>{const h=document.querySelector('.match-hand');const b=document.querySelector('.match-bottom');const r=b.getBoundingClientRect();return Math.round(r.bottom-window.innerHeight)}""")
        small=pg.evaluate("""()=>[...document.querySelectorAll('.match button')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height<40}).length""")
        res.append(f'match:ov{ov}/bottomOver{clip}/small{small}')
        print(f'{w}x{h}', ' '.join(res), 'errors',len(errs)); ctx.close()
    b.close()
