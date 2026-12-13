import sys
from playwright.sync_api import sync_playwright
W, H, mobile = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3] == '1'
bad = 0
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = br.new_context(viewport={'width': W, 'height': H}, has_touch=mobile, is_mobile=mobile).new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file:///home/claude/dist/index.html'); pg.wait_for_timeout(1200)
    def chk(s, tap=False):
        global bad
        loc = pg.locator(s).first
        try: loc.scroll_into_view_if_needed(timeout=2000)
        except Exception: pass
        bb = loc.bounding_box()
        if not bb or bb['width'] == 0: print('  NO VISIBLE', s); bad += 1; return
        x, y = bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2
        ok = pg.evaluate(f"(()=>{{const e=document.elementFromPoint({x},{y}),t=document.querySelector({s!r});return !!e&&(e===t||t.contains(e)||(e.tagName==='LABEL'&&e.contains(t)))}})()")
        if not ok: print('  TAPADO', s); bad += 1
        if tap and ok:
            (pg.touchscreen.tap(x, y) if mobile else pg.mouse.click(x, y)); pg.wait_for_timeout(350)
    # página de inicio
    for s in ['#homeGo', '#homeAbout']: chk(s)
    chk('#homeGo', True)
    assert pg.is_visible('#menu'), 'Empezar no abrió el selector con un toque real'
    # menú
    for s in ['#menuClose', '#menuGrid [data-go=bh]', '#menuGrid [data-go=ana]', '#menuGrid [data-go=lab]', '#menuGrid [data-go=sb]', '#menuGrid [data-go=ray]']: chk(s)
    chk('#menuGrid [data-go=ana]', True)
    assert pg.evaluate("window.ANA_OPEN===true"), 'anatomía no abrió con un toque real'
    for s in ['#menuBtn', '#cockChip', '#anaPick', '#anaPrev', '#anaNext', '#anaScale [data-s=vis]', '#anaSpinBtn', '#anaTop .q']: chk(s)
    if W < 860: chk('#anaGrip', True)
    chk('#anaBody .layers button', True)
    sel = pg.evaluate("ANATOMY_UI._A.sel"); print('  capa elegida por lista:', sel)
    # tocar el corte: buscar un punto del canvas que dé una capa interna
    hit = pg.evaluate("""(()=>{const c=document.querySelector('#anaC').getBoundingClientRect();for(let y=c.top+40;y<c.bottom-40;y+=12)for(let x=c.left+20;x<c.right-20;x+=12){const i=ANATOMY_UI._pick(x,y);if(i===0)return [x,y]}return null})()""")
    print('  punto del núcleo en pantalla:', hit)
    if hit:
        pg.evaluate("document.querySelector('#anaPanel').classList.add('closed')") if mobile else None
        if mobile: pg.wait_for_timeout(300)
        hit = pg.evaluate("""(()=>{const c=document.querySelector('#anaC').getBoundingClientRect();for(let y=c.top+40;y<c.bottom-40;y+=12)for(let x=c.left+20;x<c.right-20;x+=12){const i=ANATOMY_UI._pick(x,y);if(i===0){const e=document.elementFromPoint(x,y);if(e&&e.id==='anaC')return [x,y]}}return null})()""")
        (pg.touchscreen.tap(*hit) if mobile else pg.mouse.click(*hit)); pg.wait_for_timeout(400)
        print('  capa tras tocar el corte:', pg.evaluate("ANATOMY_UI._A.sel"), '(0 = núcleo interno)')
        if pg.evaluate("ANATOMY_UI._A.sel") != 0: bad += 1; print('  FALLA el toque en el corte')
    chk('#anaPick', True); chk('#anaListIn [data-bi]', True)
    pg.evaluate("ANATOMY_UI._setBody(ANATOMY_UI._bodies.findIndex(b=>b.id=='agujero'))"); pg.wait_for_timeout(400)
    if mobile: pg.evaluate("document.querySelector('#anaPanel').classList.remove('closed')"); pg.wait_for_timeout(300)
    chk('#anaSpin')
    # recorrer todos los astros sin errores
    n = pg.evaluate("ANATOMY_UI._bodies.length")
    for i in range(n):
        pg.evaluate(f"ANATOMY_UI._setBody({i})"); pg.wait_for_timeout(60)
    # menú desde anatomía y volver al agujero
    chk('#menuBtn', True); chk('#menuGrid [data-go=bh]', True)
    assert not pg.evaluate("window.ANA_OPEN"), 'anatomía no se cerró'
    for s in ['#modes [data-mode=fall]', '#toolRay', '#labOpen', '#menuBtn', '#cockChip']: chk(s)
    chk('#modes [data-mode=fall]', True); chk('#fallGo'); chk('#farToggle')
    chk('#modes [data-mode=orbit]', True)
    for sec, sels in [('lab', ['#labCalc', '#labPlay', '#menuBtn']), ('orb', ['#orbLaunch', '#orbPlay', '#menuBtn']), ('fun', ['#menuBtn']), ('sb', ['#sbPick', '#sbAdd', '#sbGrid', '#sbZones', '#sbTrails', '#sbPlay', '#sbSpeed', '#sbReset', '#menuBtn'])]:
        pg.evaluate(f"RAO.go('{sec}')"); pg.wait_for_timeout(500)
        if mobile and sec != 'fun': pg.evaluate("for (const g of ['#labPanel','#orbPanel']) { const e=document.querySelector(g); if (e) e.classList.remove('closed'); }"); pg.wait_for_timeout(300)
        for s in sels: chk(s)
    pg.evaluate("RAO.go('ns')"); pg.wait_for_timeout(700)
    for s in ['#menuBtn', '#nsPhases [data-p=\"0\"]', '#nsSurf', '#nsPlay', '#nsTime', '#nsSpeed']: chk(s)
    chk('#nsPhases [data-p=\"5\"]', True)
    assert pg.evaluate("NS_UI._NS.ph") == 5, 'no cambió a la fase final con un toque'
    chk('#nsEnd [data-end=choque]', True)
    assert pg.evaluate("NS_UI._NS.end") == 'choque'
    if W < 860: chk('#nsGrip', True)
    chk('#nsM'); chk('#nsEos [data-e=rigida]', True); chk('#nsChirpSnd')
    assert pg.evaluate("NS_UI._NS.eos") == 'rigida'
    chk('#nsEnd [data-end=enfriar]', True); chk('#nsGlitch', True); chk('#nsSnd')
    chk('#nsSurf', True); pg.wait_for_timeout(300)
    assert pg.evaluate("NS_UI._NS.surf") is True
    chk('#nsAna', True); pg.wait_for_timeout(500)
    assert pg.evaluate("window.ANA_OPEN && ANATOMY_UI._bodies[ANATOMY_UI._A.idx].id") == 'estrella_neutrones', 'el vínculo a anatomía falló'
    chk('#menuBtn', True); chk('#menuAbout', True); pg.wait_for_timeout(500)
    assert pg.evaluate("window.ABOUT_OPEN") is True, 'Acerca de no abrió'
    if W < 1100: chk('#aboutTocBtn', True)
    chk('#aboutToc [data-a=ns]', True)
    # viaje al centro de la Tierra y sistema solar
    chk('#menuBtn', True); chk('#menuGrid [data-go=geo]', True); pg.wait_for_timeout(500)
    assert pg.evaluate("window.GEO_OPEN") is True, 'la Tierra no abrió'
    for s in ['#geoPlay', '#geoSlider', '#geoSpeed', '#geoTop [data-m=sismo]', '#geoTop [data-m=tunel]']: chk(s)
    if W < 860: chk('#geoGrip', True)
    chk('#geoBody [data-ch=P]', True); chk('#geoBody [data-tab=capas]', True); chk('#geoBody [data-go]', True)
    chk('#geoTop [data-m=sismo]', True); chk('#geoBody [data-w=S]', True); chk('#geoPlay', True); chk('#geoPlay', True)
    chk('#geoTop [data-m=tunel]', True); chk('#geoPlay', True)
    if W < 860: chk('#geoGrip', True)
    chk('#menuBtn', True); chk('#menuGrid [data-go=solar]', True); pg.wait_for_timeout(500)
    assert pg.evaluate("window.SOLAR_OPEN") is True, 'el sistema solar no abrió'
    for s in ['#ssScale', '#ssOrb', '#ssSpeed', '#ssToday', '#sbPlay']: chk(s)
    chk('#ssScale', True); chk('#ssToday', True)
    chk('#menuBtn', True); chk('#menuGrid [data-go=bbh]', True); pg.wait_for_timeout(600)
    assert pg.evaluate('window.BBH_OPEN') is True, 'la fusión no abrió'
    for s in ['#bbhPlay', '#bbhSlider', '#bbhSpeed']: chk(s)
    if W < 860: chk('#bbhGrip', True)
    chk('#bbhBody [data-tab=sistema]', True); chk('#bbhBody [data-p=gw190521]', True); chk('#bbhBody [data-tab=final]', True); chk('#bbhBody [data-tab=ahora]', True); chk('#bbhBody [data-a=near]', True)
    if W < 860: chk('#bbhGrip', True)
    chk('#menuBtn', True); chk('#menuGrid [data-go=vida]', True); pg.wait_for_timeout(600)
    assert pg.evaluate('window.STL_OPEN') is True, 'vida de las estrellas no abrió'
    for s in ['#stlPlay', '#stlSlider', '#stlSpeed']: chk(s)
    if W < 860: chk('#stlGrip', True)
    chk('#stlBody [data-p="18"]', True); chk('#stlBody [data-m=cumulo]', True); chk('#stlBody [data-age="1e8"]', True); chk('#stlBody [data-m=estrella]', True)
    if W < 860: chk('#stlGrip', True)
    chk('#menuBtn', True); chk('#menuGrid [data-go=relojes]', True); pg.wait_for_timeout(600)
    assert pg.evaluate('window.CLK_OPEN') is True, 'relojes no abrió'
    for s in ['#clkPlay', '#clkSlider', '#clkSpeed']: chk(s)
    if W < 860: chk('#clkGrip', True)
    chk('#clkBody [data-d="26000"]', True); chk('#clkBody [data-tab=gps]', True); chk('#clkBody [data-alt="400"]', True); chk('#clkBody [data-tab=agujero]', True); chk('#clkBody [data-r=isco]', True)
    if W < 860: chk('#clkGrip', True)
    chk('#menuBtn', True); chk('#menuGrid [data-go=carga]', True); pg.wait_for_timeout(600)
    assert pg.evaluate('window.KN_OPEN') is True, 'agujero con carga no abrió'
    for s in ['#knPlay', '#knSlider', '#knSpeed']: chk(s)
    if W < 860: chk('#knGrip', True)
    chk('#knBody [data-p="1"]', True); chk('#knBody [data-p="2"]', True); chk('#knA'); chk('#knQ')
    if W < 860: chk('#knGrip', True)
    chk('#menuBtn', True); chk('#menuGrid [data-go=sonda]', True); pg.wait_for_timeout(600)
    assert pg.evaluate('window.PRB_OPEN') is True, 'sonda no abrió'
    for s in ['#prbPlay', '#prbSlider', '#prbSpeed']: chk(s)
    if W < 860: chk('#prbGrip', True)
    chk('#prbBody [data-v2=sonda]', True); chk('#prbBody [data-m="4300000"]', True); chk('#prbR'); chk('#prbBody [data-v2=nave]', True)
    if W < 860: chk('#prbGrip', True)
    chk('#menuBtn', True); chk('#menuGrid [data-go=comparar]', True); pg.wait_for_timeout(600)
    assert pg.evaluate('window.CMP_OPEN') is True, 'el comparador no abrió'
    for s in ['#cmpA', '#cmpB']: chk(s)
    chk('#cmpBody [data-p="2"]', True); chk('#cmpBody [data-a=swap]', True)
    if W < 860: chk('#cmpGrip', True); chk('#cmpGrip', True)
    chk('#menuBtn', True); chk('#menuTours', True); chk('#tourListIn [data-tour=tiempo]', True); pg.wait_for_timeout(700)
    assert pg.is_visible('#tour'), 'el recorrido no arrancó con un toque real'
    for _ in range(2): chk('#tourNext', True); pg.wait_for_timeout(500)
    chk('#tourPrev', True); chk('#tourMin', True); chk('#tourMin', True); chk('#tourClose', True)
    lastsec = pg.evaluate('document.body.dataset.sec'); chk('#menuBtn', True); chk('#menuHome', True)
    assert pg.is_visible('#home'), 'Inicio no volvió a la página de inicio'
    chk('#homeLast', True); pg.wait_for_timeout(400)
    assert pg.evaluate("document.body.dataset.sec") == lastsec, 'Seguir no volvió a la última sección'
    print('  errores de página:', errs[:5])
    print('RESULTADO', 'OK' if bad == 0 and not errs else f'{bad} problemas')
    br.close()
