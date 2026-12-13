import sys
from playwright.sync_api import sync_playwright
W, H, mobile, tag = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3] == '1', sys.argv[4]
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = br.new_context(viewport={'width': W, 'height': H}, has_touch=mobile, is_mobile=mobile).new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append('console ' + m.text) if m.type == 'error' else None)
    pg.goto('file:///home/claude/dist/index.html#ns'); pg.wait_for_timeout(1500)
    shots = [('p0', 0, None, .5), ('p1', 1, None, .3), ('p1b', 1, None, .7), ('p2', 2, None, .5), ('p3', 3, None, .1), ('p4', 4, None, .3),
             ('fe', 5, 'enfriar', .5), ('fm', 5, 'magnetar', .4), ('fc1', 5, 'choque', .3), ('fc2', 5, 'choque', .8), ('ft', 5, 'tragar', .5), ('ft2', 5, 'tragar', 1)]
    for name, ph, end, t in shots:
        pg.evaluate(f"(()=>{{const N=NS_UI._NS; N.ph={ph}; {f'N.end={end!r};' if end else ''} N.t={t}; N.play=false; NS_UI._panel();}})()")
        pg.wait_for_timeout(700); pg.screenshot(path=f'shots/{tag}_ns_{name}.png')
    pg.evaluate("(()=>{const N=NS_UI._NS; N.ph=4; N.t=.3; NS_UI._panel(); document.querySelector('#nsSurf').click();})()"); pg.wait_for_timeout(1500)
    pg.screenshot(path=f'shots/{tag}_ns_surf.png')
    print('errors:', errs[:6])
    br.close()
