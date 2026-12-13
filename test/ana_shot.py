import sys
from playwright.sync_api import sync_playwright
W, H, mobile = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3] == '1'
tag = sys.argv[4]
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = br.new_context(viewport={'width': W, 'height': H}, has_touch=mobile, is_mobile=mobile).new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append('console ' + m.text) if m.type == 'error' else None)
    pg.goto('file:///home/claude/dist/index.html'); pg.wait_for_timeout(1500)
    pg.screenshot(path=f'shots/{tag}_menu.png')
    pg.evaluate("RAO.go('ana')"); pg.wait_for_timeout(1200)
    pg.screenshot(path=f'shots/{tag}_ana_tierra.png')
    for bid, extra in [('sol', ''), ('jupiter', ''), ('estrella_neutrones', ''), ('agujero', ''), ('haumea', ''), ('ganimedes', "document.querySelector('#anaScale [data-s=vis]').click()")]:
        pg.evaluate(f"ANATOMY_UI._setBody(ANATOMY_UI._bodies.findIndex(b=>b.id=='{bid}'))")
        if extra: pg.evaluate(extra)
        pg.wait_for_timeout(700)
        pg.screenshot(path=f'shots/{tag}_ana_{bid}.png')
    pg.evaluate("RAO.go('bh')"); pg.wait_for_timeout(1500)
    pg.screenshot(path=f'shots/{tag}_bh.png')
    for s in ['lab', 'orb', 'fun']:
        pg.evaluate(f"RAO.go('{s}')"); pg.wait_for_timeout(900); pg.screenshot(path=f'shots/{tag}_{s}.png')
    print('errors:', errs[:8])
    br.close()
