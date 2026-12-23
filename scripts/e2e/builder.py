import sys
from playwright.sync_api import sync_playwright
w=int(sys.argv[1]); h=int(sys.argv[2]); tag=sys.argv[3]
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':w,'height':h},has_touch=True)
    pg=ctx.new_page(); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.goto('http://localhost:8123/#/builder/new'); pg.reload(); pg.wait_for_timeout(800)
    pg.screenshot(path=f'/tmp/{tag}_sovpick.png')
    pg.click('.sov-card >> nth=0'); pg.wait_for_timeout(500)
    # add cards by clicking pool items
    n=0
    for i in range(60):
        items=pg.query_selector_all('.pool-item')
        if not items: break
        tab=pg.query_selector('.builder-tabs')
        if tab and tab.is_visible(): pg.click('role=tab[name="Cards"]')
        it=pg.query_selector_all('.pool-item')[i%12]
        it.scroll_into_view_if_needed(); it.click(); n+=1
        pg.wait_for_timeout(15)
    pg.wait_for_timeout(300)
    pg.screenshot(path=f'/tmp/{tag}_builder.png')
    txt=pg.inner_text('.count-text') if pg.query_selector('.count-text') else 'n/a'
    print('count',txt)
    if pg.query_selector('.builder-tabs') and pg.query_selector('.builder-tabs').is_visible():
        pg.click('role=tab[name^="Deck"]'); pg.wait_for_timeout(300); pg.screenshot(path=f'/tmp/{tag}_builder_deck.png')
    pg.click('text=Save'); pg.wait_for_timeout(300)
    pg.reload(); pg.wait_for_timeout(800)
    pg.goto('http://localhost:8123/#/decks'); pg.reload(); pg.wait_for_timeout(800)
    print('saved decks visible:', len(pg.query_selector_all('.deck-wrap')))
    pg.screenshot(path=f'/tmp/{tag}_decks.png')
    print('errors',errs[:4]); b.close()
