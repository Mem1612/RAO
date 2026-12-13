import sys, time
from playwright.sync_api import sync_playwright
W, H, name, setup, run_s = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3], sys.argv[4], float(sys.argv[5])
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': W, 'height': H}, device_scale_factor=1, has_touch='touch' in name)
    errs = []
    pg.on('console', lambda m: errs.append(m.type + ': ' + m.text) if m.type in ('error',) else None)
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    pg.goto('file:///home/claude/dist/index.html#bh'); pg.wait_for_timeout(400)
    pg.evaluate(setup)
    t0 = time.time()
    while time.time() - t0 < run_s:
        pg.wait_for_timeout(1000)
        st = pg.evaluate("(() => { const T = window.__tid; return T.last ? [T.last.stats.r.toFixed(2), T.last.extent.toFixed(4), T.last.stats.t.toFixed(1), T.last.stats.dead.toFixed(2)] : null })()")
        print(round(time.time() - t0), st, flush=True)
        if len(sys.argv) > 6 and st and float(st[2]) > float(sys.argv[6]): break
    pg.evaluate("document.querySelector('#tidGo').click()")
    t1 = time.time()
    while time.time() - t1 < 120:
        s = pg.evaluate('window.__sim.status()')
        if s['row'] >= s['h']: break
        pg.wait_for_timeout(300)
    pg.screenshot(path=f'shots/{name}.png')
    for e in errs[:10]: print(e)
    b.close()
