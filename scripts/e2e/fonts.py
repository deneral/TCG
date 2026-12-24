from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_context(viewport={'width':1180,'height':820}).new_page(); got=[]
    pg.on('response',lambda r: got.append((r.status,r.url.split('/')[-1])) if 'woff' in r.url else None)
    pg.goto('http://localhost:8124/echoes-of-eternity/'); pg.wait_for_timeout(1500)
    print('font files:',got)
    print('h1 family:',pg.evaluate("getComputedStyle(document.querySelector('h1')).fontFamily")[:40])
    print('faces:',pg.evaluate("[...document.fonts].map(f=>f.family+':'+f.status)")[:8]); b.close()
