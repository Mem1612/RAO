import sys, json, time
from playwright.sync_api import sync_playwright
url = 'file:///home/claude/dist/index.html#bh'
W, H = int(sys.argv[1]), int(sys.argv[2]); name = sys.argv[3]; js = sys.argv[4] if len(sys.argv) > 4 else ''
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': W, 'height': H}, device_scale_factor=1, has_touch='touch' in name)
    errs = []
    pg.on('console', lambda m: errs.append(m.type + ': ' + m.text) if m.type in ('error', 'warning') else None)
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    pg.goto(url)
    pg.wait_for_timeout(500)
    if js: pg.evaluate(js); pg.wait_for_timeout(300)
    t0 = time.time()
    while time.time() - t0 < 240:
        st = pg.evaluate('window.__sim && window.__sim.status()')
        if st and st['row'] >= st['h'] and st['h'] > 0: break
        pg.wait_for_timeout(500)
    print('status', st, 'secs', round(time.time() - t0, 1))
    pg.screenshot(path=f'shots/{name}.png')
    for e in errs[:10]: print(e)
    b.close()
