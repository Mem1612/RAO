# Verificación de combinaciones: recorre flujos entre secciones y combinaciones de controles,
# y después de cada acción comprueba que no haya errores y que el estado de la interfaz sea coherente.
# Uso: python3 test/combos.py ANCHO ALTO MOVIL PARTE   (PARTE: flujos, agujero, marea, orbitas, anatomia, neutrones, acerca, azar, giro)
import sys, os, random, itertools, io
from playwright.sync_api import sync_playwright
from PIL import Image, ImageStat
W, H, mobile, part = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3] == '1', sys.argv[4]
random.seed(int(sys.argv[6]) if len(sys.argv) > 6 else 1234)
NAZ = int(sys.argv[5]) if len(sys.argv) > 5 else 500
fails, steps = [], 0

INV = """() => {
  const open = {lab: !!window.LAB_OPEN, orb: !!window.ORB_OPEN, fun: !!window.FUNNEL_OPEN, ana: !!window.ANA_OPEN, ns: !!window.NS_OPEN, about: !!window.ABOUT_OPEN, sb: !!window.SB_OPEN, solar: !!window.SOLAR_OPEN, geo: !!window.GEO_OPEN, bbh: !!window.BBH_OPEN, vida: !!window.STL_OPEN, relojes: !!window.CLK_OPEN, carga: !!window.KN_OPEN, sonda: !!window.PRB_OPEN, comparar: !!window.CMP_OPEN};
  const on = Object.keys(open).filter(k => open[k]);
  const sec = document.body.dataset.sec, t = document.querySelector('#toast');
  const toastErr = t && !t.hidden && /contámelo/.test(t.textContent) ? t.textContent : '';
  const menu = !document.querySelector('#menu').hidden;
  const want = (sec === 'bh' || sec === 'ray') ? [] : [sec];
  return {on, sec, toastErr, menu, ok: on.length === want.length && on.every((k, i) => k === want[i])};
}"""

with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'])
    ctx = br.new_context(viewport={'width': W, 'height': H}, has_touch=mobile, is_mobile=mobile)
    import pathlib
    KX = pathlib.Path('/tmp/kx/node_modules/katex/dist')
    ctx.route('https://cdnjs.cloudflare.com/**', lambda r: r.fulfill(path=str(KX / r.request.url.split('/0.16.9/')[-1])) if (KX / r.request.url.split('/0.16.9/')[-1]).exists() else r.abort())
    if os.environ.get('GLDBG'): ctx.add_init_script('''(()=>{const P=WebGL2RenderingContext.prototype, ge=P.getError; let busy=false;
      for (const k of Object.getOwnPropertyNames(P)) { const d=Object.getOwnPropertyDescriptor(P,k); if(!d||typeof d.value!=='function'||k==='getError') continue; const f=d.value;
        if(k==='texImage2D'){ P[k]=function(...a){ if(!(a[3]>=1&&a[3]<=4096&&a[4]>=1&&a[4]<=4096)) console.warn('GLERR tamaño raro texImage2D '+a[3]+'x'+a[4]+' sec='+document.body.dataset.sec+' canvas='+document.querySelector('#c').width+'x'+document.querySelector('#c').height+' '+(new Error().stack||'').split('\\n').slice(2,5).join(' | ')); return f.apply(this,a); }; continue; }
        P[k]=function(...a){ const r=f.apply(this,a); if(!busy){ busy=true; const e=ge.call(this); busy=false; if(e){ console.warn('GLERR '+e+' en '+k+'('+a.map(x=>typeof x==='number'?x:typeof x).join(',')+') sec='+document.body.dataset.sec+' '+(new Error().stack||'').split('\\n').slice(2,5).join(' | ')); } } return r; }; } })();''')
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append('pageerror ' + str(e)[:200]))
    pg.on('console', lambda m: errs.append('console ' + m.text[:200]) if m.type == 'error' else (print(m.text[:400], flush=True) if 'GLERR' in m.text else None))
    pg.goto('file:///home/claude/dist/index.html#bh'); pg.wait_for_timeout(1500)
    if os.environ.get('GLDBG'): pg.evaluate('''(()=>{const S=window.__sim.S; let q=S.quality; Object.defineProperty(S,'quality',{get(){return q}, set(v){ if(!['baja','media','alta','ultra'].includes(v)) console.warn('GLERR quality='+JSON.stringify(v)+' '+(new Error().stack||'').split('\\n').slice(1,6).join(' | ')); q=v; }});})()''')

    def check(label, render=False):
        global steps
        steps += 1
        st = pg.evaluate(INV)
        if errs: fails.append(f'{label}: {errs[:2]}'); errs.clear()
        if not st['ok']: fails.append(f'{label}: secciones abiertas {st["on"]} con sección {st["sec"]}')
        if st['toastErr']: fails.append(f'{label}: aviso de error "{st["toastErr"][:120]}"')
        if render:
            img = Image.open(io.BytesIO(pg.screenshot(type='png'))).convert('L').resize((80, 80))
            if ImageStat.Stat(img).stddev[0] < 2.0: fails.append(f'{label}: pantalla uniforme (¿no dibujó?)')

    def go(sec, via_menu=False):
        if sec in ('orb', 'fun') and via_menu:
            go('sb', True); openpanel('#sbPanel'); pg.evaluate("document.querySelector('#sbBody [data-tab=fis]').click()"); pg.wait_for_timeout(150)
            try: pg.locator('#sbBody [data-a=%s]' % ('exorb' if sec == 'orb' else 'exfun')).first.click(timeout=6000)
            except Exception:
                fails.append('no se pudo ir a %s por el sandbox: %s' % (sec, pg.evaluate("(()=>{const b=document.querySelector('#sbBody [data-a=exfun]'); const r=b&&b.getBoundingClientRect(); const P=document.querySelector('#sbPanel'); return {sec:document.body.dataset.sec, sbHidden:document.querySelector('#sb').hidden, cls:document.querySelector('#sb').className, panel:P.className, pr:[P.getBoundingClientRect().top,P.offsetHeight,P.scrollTop], r:r&&[r.x,r.y,r.width,r.height], disp:b&&getComputedStyle(b).display, menu:document.querySelector('#menu').hidden, solar:SB_UI._SB.solar, anc:(()=>{let e=b,o=[];while(e){const c=getComputedStyle(e);if(c.display==='none'||e.hidden)o.push(e.id||e.className||e.tagName);e=e.parentElement}return o})(), html:document.querySelector('#sbBody').innerHTML.slice(0,200)}})()")))
            pg.wait_for_timeout(250); return
        if via_menu:
            if pg.is_visible('#tourList'): pg.click('#tourListClose'); pg.wait_for_timeout(100)
            if pg.is_visible('#home'): pg.click('#homeGo'); pg.wait_for_timeout(150)
            if not pg.is_visible('#menu'): pg.click('#menuBtn'); pg.wait_for_timeout(120)
            pg.click(f'#menuGrid [data-go={sec}]')
        else: pg.evaluate(f"RAO.go('{sec}')")
        pg.wait_for_timeout(250)

    def click(sel, wait=120):
        loc = pg.locator(sel).first
        if loc.count() == 0 or not loc.is_visible(): return False
        try: loc.click(timeout=6000)
        except Exception as e:
            info = pg.evaluate(f"""(()=>{{const t=document.querySelector({sel!r}); const b=t.getBoundingClientRect(); const e=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2); return [Math.round(b.x),Math.round(b.y),Math.round(b.width),Math.round(b.height), e ? (e.id || e.className || e.tagName) : null, e && e.closest('[id]') ? e.closest('[id]').id : null, (()=>{{const P=t.closest('aside,#panel,section'); if(!P) return null; const r=P.getBoundingClientRect(); return [P.id, P.className, Math.round(r.top), Math.round(r.height), P.scrollTop, P.scrollHeight, P.clientHeight, getComputedStyle(P).overflowY]}})(), document.scrollingElement.scrollTop, window.__sim.S.mode]}})()""")
            fails.append(f'no se pudo tocar {sel}: tapado por {info}'); return False
        pg.wait_for_timeout(wait); return True

    def setr(sel, v):  # deslizador o selector a un valor
        pg.evaluate(f"(()=>{{const e=document.querySelector({sel!r}); if(!e) return; e.value={v!r}; e.dispatchEvent(new Event('input',{{bubbles:true}})); e.dispatchEvent(new Event('change',{{bubbles:true}}));}})()"); pg.wait_for_timeout(80)

    def openpanel(sel):
        pg.evaluate(f"(()=>{{const e=document.querySelector({sel!r}); if(e) e.classList.remove('closed');}})()"); pg.wait_for_timeout(150)

    def sweep(sec, pre, rounds=2):  # recorre una sección con el esqueleto común: pestañas, botones del panel, deslizadores y reproducción
        go(sec, True); pg.wait_for_timeout(800); check(f'{sec} abierta', render=True)
        def raro(l):
            txt = pg.inner_text(f'#{pre}Body')
            if 'NaN' in txt or 'undefined' in txt or 'Infinity' in txt: fails.append(f'{sec} {l}: datos raros {txt[:160]!r}')
        for r in range(rounds):
            openpanel(f'#{pre}Panel')
            tabs = pg.evaluate(f"[...document.querySelectorAll('#{pre}Body .sbtabs button')].map(b => {{ const k = Object.keys(b.dataset)[0]; return k + '=' + b.dataset[k]; }})")
            for tb in tabs or ['']:
                if tb: pg.evaluate(f"document.querySelector('#{pre}Body [data-{tb.split('=')[0]}=\"{tb.split('=')[1]}\"]').click()"); pg.wait_for_timeout(150)
                n = pg.evaluate(f"[...document.querySelectorAll('#{pre}Body .chips button')].filter(b => !b.dataset.ana && !b.dataset.sec && !b.dataset.goto).length")
                for i in range(n):
                    openpanel(f'#{pre}Panel')
                    pg.evaluate(f"(()=>{{const b=[...document.querySelectorAll('#{pre}Body .chips button')].filter(b => !b.dataset.ana && !b.dataset.sec && !b.dataset.goto)[{i}]; if (b) b.click();}})()"); pg.wait_for_timeout(180)
                    raro(f'{tb} botón {i}'); check(f'{sec} {tb} botón {i}')
                for sl in pg.evaluate(f"[...document.querySelectorAll('#{pre}Body input[type=range]')].map(e => e.id)"):
                    for f in [0, 0.37, 1, 0.5]:
                        pg.evaluate(f"(()=>{{const e=document.getElementById('{sl}'); if(!e) return; e.value = +e.min + (+e.max - +e.min) * {f}; e.dispatchEvent(new Event('input',{{bubbles:true}})); e.dispatchEvent(new Event('change',{{bubbles:true}}));}})()"); pg.wait_for_timeout(150)
                        raro(f'{sl}={f}'); check(f'{sec} {sl}={f}')
                for v in ['0', '250', '600', '900', '1000']: setr(f'#{pre}Slider', v); pg.wait_for_timeout(200); raro(f'tiempo {v}'); check(f'{sec} {tb} tiempo {v}', render=(v == '600' and r == 0))
                for sp in ['4', '1']: setr(f'#{pre}Speed', sp)
                click(f'#{pre}Play'); pg.wait_for_timeout(900); click(f'#{pre}Play'); raro('reproducir'); check(f'{sec} {tb} reproducir')
        for _ in range(6):
            x, y = random.randint(int(W * .15), int(W * .6)), random.randint(int(H * .2), int(H * .6))
            if mobile: pg.touchscreen.tap(x, y)
            else: pg.mouse.click(x, y)
            pg.wait_for_timeout(120); check(f'{sec} toque')

    SECS = ['bh', 'ray', 'sb', 'solar', 'geo', 'bbh', 'vida', 'relojes', 'carga', 'sonda', 'comparar', 'lab', 'ana', 'ns', 'about', 'orb', 'fun']
    if part == 'flujos':
        for a, b in itertools.permutations(SECS, 2):
            go(a, via_menu=True); check(f'ir a {a}')
            go(b, via_menu=True); check(f'{a} → {b}', render=(b != 'about' and random.random() < .25))
        # menú abierto y cerrado sin elegir, desde cada sección
        for a in SECS:
            go(a); click('#menuBtn'); click('#menuClose'); check(f'menú abrir/cerrar en {a}')
        # cabina abierta/cerrada en cada sección
        for a in SECS:
            go(a); click('#cockChip'); check(f'cabina en {a}'); click('#cockChip')
        # calidad global en cada valor y en cada sección con dibujo
        for q in ['baja', 'media', 'alta', 'ultra', 'auto']:
            click('#menuBtn'); setr('#menuQ', q); click('#menuClose')
            for a in ['bh', 'ana', 'ns']: go(a); pg.wait_for_timeout(300); check(f'calidad {q} en {a}', render=True)

    if part == 'agujero':
        go('bh'); openpanel('#panel')
        toggles = ['#diskOn', '#doppler', '#visualT', '#turb', '#spinDisk', '#eht', '#bloom']
        tabs = {'#diskOn': 'pDisk', '#doppler': 'pDisk', '#visualT': 'pDisk', '#turb': 'pDisk', '#spinDisk': 'pDisk', '#eht': 'pView', '#bloom': 'pView'}
        def tog(sel, val):
            pg.evaluate(f"(()=>{{const b=document.querySelector('.tabs button[data-pane={tabs[sel]}]'); if (!b.classList.contains('on')) b.click();}})()")
            pg.evaluate(f"(()=>{{const e=document.querySelector({sel!r}); if (e.checked !== {str(val).lower()}) e.click();}})()"); pg.wait_for_timeout(60)
        for mode in ['orbit', 'fly', 'fall']:
            pg.evaluate(f"window.__sim.setMode('{mode}')"); pg.wait_for_timeout(200)
            for a, b in itertools.combinations(toggles, 2):
                for va, vb in [(True, True), (True, False), (False, True), (False, False)]:
                    tog(a, va); tog(b, vb)
                check(f'{mode}: {a}/{b}', render=random.random() < .08)
            for t in toggles: tog(t, t in ('#diskOn', '#doppler', '#turb', '#bloom'))
            for m in ['10', '4300000', '6500000000', '100000000']:
                pg.evaluate(f"document.querySelector('.tabs button[data-pane=pHole]').click(); document.querySelector('#pHole [data-mass=\"{m}\"]').click()"); pg.wait_for_timeout(150); check(f'{mode}: masa {m}', render=True)
            for sel, vals in [('#spin', ['0', '0.998', '0.5']), ('#dist', ['0.5', '6', '1.505']), ('#mdot', None), ('#diskOut', None), ('#ev', ['-5', '4', '-1']), ('#fov', ['5', '120', '60']), ('#stars', ['0', '3', '1']), ('#milky', ['0', '3', '1'])]:
                if vals is None:
                    mn, mx = pg.evaluate(f"(()=>{{const e=document.querySelector({sel!r}); return e ? [e.min, e.max] : [null, null];}})()")
                    if mn is None: continue
                    vals = [mn, mx, mn]
                for v in vals: setr(sel, v); pg.wait_for_timeout(60)
                check(f'{mode}: {sel} extremos', render=True)
            for q in ['baja', 'media', 'alta', 'ultra']: setr('#quality', q); check(f'{mode}: calidad {q}')
        # caída completa con observador lejano y cambios de modo en medio
        pg.evaluate("window.__sim.setMode('fall')"); pg.wait_for_timeout(200)
        click('#farToggle'); click('#fallGo'); pg.wait_for_timeout(2500); check('cayendo con observador lejano', render=True)
        pg.evaluate("window.__sim.setMode('orbit')"); pg.wait_for_timeout(300); check('cambio a orbitar en medio de la caída', render=True)
        pg.evaluate("window.__sim.setMode('fall')"); click('#fallGo'); pg.wait_for_timeout(6000); check('caída larga hasta adentro', render=True)
        click('#fallReset'); check('reiniciar caída')
        go('lab'); check('abrir laboratorio durante la caída'); go('bh'); check('volver al agujero')
        # EHT con cada resolución y preset M87
        openpanel('#panel'); tog('#eht', True)
        for r in ['20', '10', '0']: setr('#ehtRes', r); check(f'EHT resolución {r}', render=True)
        click('#ehtM87'); check('EHT preset M87', render=True); tog('#eht', False)
        # herramienta de rayo: varios toques
        go('ray');
        for k in range(4):
            x, y = random.randint(int(W * .2), int(W * .6)), random.randint(int(H * .25), int(H * .6))
            (pg.touchscreen.tap(x, y) if mobile else pg.mouse.click(x, y)); pg.wait_for_timeout(250); check(f'rayo {k}')
        click('#rayClose'); check('cerrar rayo')

    if part == 'marea':
        go('lab'); openpanel('#labPanel')
        kinds = pg.evaluate("[...document.querySelectorAll('#labKinds [data-k]')].map(b => b.dataset.k)")
        bhs = pg.evaluate("[...document.querySelectorAll('#labBH [data-mass]')].map(b => b.dataset.mass)")
        setr('#labN', '250')
        for kind in kinds:
            for gas in [False, True]:
                pg.evaluate(f"document.querySelector('#labKinds [data-k=\"{kind}\"]').click()")
                pg.evaluate(f"(()=>{{const e=document.querySelector('#labGas'); if (e.checked !== {str(gas).lower()}) e.click();}})()")
                m = random.choice(bhs); pg.evaluate(f"document.querySelector('#labBH [data-mass=\"{m}\"]').click()")
                setr('#labBeta', str(random.choice([0.5, 1, 3, 8]))) if pg.locator('#labBeta').count() else None
                click('#labCalc', 200)
                for _ in range(120):
                    if pg.evaluate("document.querySelector('#labProg').hidden"): break
                    pg.wait_for_timeout(250)
                check(f'marea {kind} gas={gas} agujero={m}')
                for col in pg.evaluate("[...document.querySelectorAll('#labColor option')].map(o => o.value)"): setr('#labColor', col)
                for v in ['top', '3d']: pg.evaluate(f"(()=>{{const b=document.querySelector('#labView [data-v=\"{v}\"]') || [...document.querySelectorAll('#labView button')].find(x=>x.dataset.view==='{v}'); if (b) b.click();}})()")
                for c in ['bh', 'disk', 'body']: pg.evaluate(f"(()=>{{const b=[...document.querySelectorAll('#labCenter button')].find(x=>Object.values(x.dataset).includes('{c}')); if (b) b.click();}})()")
                click('#labFit'); click('#labPlay'); pg.wait_for_timeout(500); setr('#labTime', '0'); setr('#labSpeed', '4') if pg.locator('#labSpeed').count() else None
                check(f'marea {kind} gas={gas}: vistas y reproducción', render=True)
        # cancelar en medio, cambiar de sección calculando, volver
        pg.evaluate("document.querySelector('#labN').value='1100'; document.querySelector('#labN').dispatchEvent(new Event('change'))")
        click('#labCalc', 300); click('#labCalc', 300); check('cancelar cálculo')
        click('#labCalc', 300); go('ana'); check('salir de marea mientras calcula'); go('lab'); check('volver a marea')
        for _ in range(160):
            if pg.evaluate("document.querySelector('#labProg').hidden"): break
            pg.wait_for_timeout(250)
        check('cálculo terminado después de salir y volver', render=True)

    if part == 'orbitas':
        go('orb'); openpanel('#orbPanel')
        presets = pg.evaluate("[...document.querySelectorAll('#orbPresets button')].map((b,i)=>i)")
        for i in presets:
            for d in pg.evaluate("[...document.querySelectorAll('#orbDir button, #orbDir option')].map((b,i)=>i)") or [0]:
                pg.evaluate(f"document.querySelectorAll('#orbPresets button')[{i}].click()")
                pg.evaluate(f"(()=>{{const e=document.querySelector('#orbDir'); if (!e) return; if (e.tagName==='SELECT') {{ e.selectedIndex={d}; e.dispatchEvent(new Event('change')); }} else {{ const b=e.querySelectorAll('button')[{d}]; if (b) b.click(); }}}})()")
                click('#orbLaunch', 200); check(f'órbita preset {i} dirección {d}')
        click('#orbPlay'); pg.wait_for_timeout(800); click('#orbPlay'); check('pausa y sigue', render=True)
        for sel in ['#orbR', '#orbK', '#orbPsi', '#orbIncl']:
            mn, mx = pg.evaluate(f"(()=>{{const e=document.querySelector({sel!r}); return [e.min, e.max];}})()")
            for v in [mn, mx]: setr(sel, v); click('#orbLaunch', 150)
            check(f'órbitas {sel} extremos')
        click('#orbClear'); check('borrar órbitas')
        for t in ['pen', 'orb', 'pen']:
            pg.evaluate(f"(()=>{{const b=[...document.querySelectorAll('#orbTabs button')].find(x=>Object.values(x.dataset).includes('{t}')); if (b) b.click();}})()"); pg.wait_for_timeout(400); check(f'pestaña {t}', render=True)
        for a in ['0', '0.5', '0.998']:
            pg.evaluate(f"window.__sim.S.a = {a}"); pg.evaluate("(()=>{const b=[...document.querySelectorAll('#orbTabs button')].find(x=>Object.values(x.dataset).includes('pen')); if (b) b.click();})()"); pg.wait_for_timeout(400); check(f'Penrose con giro {a}', render=True)
        go('fun'); check('embudo', render=True)
        for a in ['0', '0.998', '0.5']:
            go('bh'); setr('#spin', a); go('fun'); check(f'embudo con giro {a}', render=True)

    if part == 'anatomia':
        go('ana'); openpanel('#anaPanel')
        n = pg.evaluate("ANATOMY_UI._bodies.length")
        for i in range(n):
            pg.evaluate(f"ANATOMY_UI._setBody({i})")
            for sc in ['real', 'vis']:
                pg.evaluate(f"document.querySelector('#anaScale [data-s={sc}]').click()")
                for cut, lab in [(True, True), (False, False), (True, False)]:
                    pg.evaluate(f"(()=>{{const A=ANATOMY_UI._A; if (A.cut !== {str(cut).lower()}) document.querySelector('#anaCut').click(); if (A.labels !== {str(lab).lower()}) document.querySelector('#anaLab').click();}})()")
                    pg.wait_for_timeout(40)
            k = pg.evaluate("document.querySelectorAll('#anaBody .layers button').length")
            for j in range(k): pg.evaluate(f"document.querySelectorAll('#anaBody .layers button')[{j}].click()")
            bid = pg.evaluate("ANATOMY_UI._bodies[ANATOMY_UI._A.idx].id")
            if bid == 'agujero':
                for a in ['0', '0.5', '0.999']: setr('#anaSpin', a); pg.wait_for_timeout(200)
            pg.wait_for_timeout(150); check(f'anatomía {bid}', render=(i % 5 == 0))
        for _ in range(8): click('#anaPrev', 60)
        for _ in range(8): click('#anaNext', 60)
        click('#anaPick'); click('#anaListClose'); click('#anaSpinBtn'); click('#anaSpinBtn'); check('anatomía botones de navegación')
        for _ in range(20):  # toques al azar sobre el corte
            x, y = random.randint(int(W * .1), int(W * .6)), random.randint(int(H * .2), int(H * .6))
            (pg.touchscreen.tap(x, y) if mobile else pg.mouse.click(x, y)); pg.wait_for_timeout(60)
        check('anatomía toques al azar')

    if part == 'neutrones':
        go('ns'); openpanel('#nsPanel')
        for ph in range(6):
            ends = ['enfriar', 'magnetar', 'choque', 'tragar'] if ph == 5 else [None]
            for e in ends:
                pg.evaluate(f"document.querySelector('#nsPhases [data-p=\"{ph}\"]').click()")
                if e: pg.evaluate(f"document.querySelector('#nsEnd [data-end={e}]').click()")
                for surf in [False, True]:
                    if pg.evaluate("NS_UI._NS.surf") != surf: click('#nsSurf')
                    for eos in ['blanda', 'media', 'rigida']:
                        click(f'#nsEos [data-e={eos}]', 60)
                        for t in ['0', '500', '1000']: setr('#nsTime', t)
                    for sel, vals in [('#nsM', ['1.1', '2.6', '1.4']), ('#nsB', ['8', '15.5', '12']), ('#nsP', ['-3', '0', '-1.7']), ('#nsH', ['0', '5', '3'])]:
                        for v in vals: setr(sel, v)
                    for b in ['#nsGlitch', '#nsSnd', '#nsSnd', '#nsReal button', '#nsSnd', '#nsFlare', '#nsChirpSnd']: click(b, 60)
                    click('#nsPlay', 300); click('#nsPlay', 60); setr('#nsSpeed', '4'); pg.wait_for_timeout(300)
                    check(f'neutrones fase {ph} final {e} superficie {surf}', render=True)
        # salir y volver mientras se reproduce y suena
        click('#nsPhases [data-p="4"]'); click('#nsSnd'); click('#nsPlay'); go('bh'); check('salir de neutrones con sonido'); go('ns'); check('volver a neutrones')
        click('#nsAna'); check('de neutrones a su anatomía')

    if part == 'sandbox':
        go('sb'); openpanel('#sbPanel')
        pids = pg.evaluate("GravPhys.PRESETS.map(p => p.id)")
        for pid in pids:
            pg.evaluate(f"SB_UI._load('{pid}')"); pg.wait_for_timeout(700)
            for sp in ['100', '0.1', '1']: setr('#sbSpeed', sp); pg.wait_for_timeout(200)
            for b in ['#sbGrid', '#sbZones', '#sbTrails', '#sbGrid', '#sbZones', '#sbTrails']: click(b, 40)
            for tab in ['sit', 'astro', 'add', 'fis']: pg.evaluate(f"document.querySelector('#sbBody [data-tab={tab}]').click()"); pg.wait_for_timeout(60)
            check(f'sandbox {pid}', render=True)
        # agregar cada tipo de astro de las tres formas, tocando la malla
        pg.evaluate("SB_UI._load('vacio')"); pg.wait_for_timeout(300)
        types = ['estrella', 'enana_roja', 'enana_blanca', 'neutrones', 'agujero', 'gigante', 'hielo', 'rocoso', 'luna', 'asteroide']
        for k, ty in enumerate(types):
            for how in ['orbita', 'lanzar', 'quieto']:
                if not pg.evaluate("SB_UI._SB.mode === 'agregar'"): click('#sbAdd')
                openpanel('#sbPanel'); pg.evaluate("document.querySelector('#sbBody [data-tab=add]').click()"); pg.wait_for_timeout(60)
                pg.evaluate(f"document.querySelector('#sbTypes [data-t={ty}]').click()"); pg.evaluate(f"document.querySelector('#sbHow [data-h={how}]').click()")
                if W < 860: pg.evaluate("document.querySelector('#sbPanel').classList.add('closed')"); pg.wait_for_timeout(260)
                n0 = pg.evaluate("SB_UI._SB.w.events.filter(e => e.text.startsWith('Agregaste')).length + SB_UI._SB.w.t*0"); x, y = int(W * (0.25 + 0.06 * (k % 5))), int(H * (0.45 + 0.04 * (k % 3)))
                if mobile: pg.touchscreen.tap(x, y)
                else:
                    pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move(x + 40, y - 20, steps=4); pg.mouse.up()
                pg.wait_for_timeout(150)
                if pg.evaluate("SB_UI._SB.w.events.filter(e => e.text.startsWith('Agregaste')).length") <= n0 and pg.evaluate("SB_UI._SB.w.events.length") < 60:
                    fails.append(f'no se agregó {ty} con {how}')
                check(f'agregar {ty} {how}')
        click('#sbAdd'); pg.wait_for_timeout(1500); check('sistema armado a mano corriendo', render=True)
        # seleccionar y usar cada acción
        for act in ['seguir', 'empujar', 'frenar', 'seguir', 'borrar']:
            pg.evaluate("(()=>{const S=SB_UI._SB; S.sel = S.w.B[S.w.B.length-1]; S.tab='astro';})()"); openpanel('#sbPanel'); pg.evaluate("document.querySelector('#sbBody [data-tab=astro]').click()")
            click(f'#sbBody [data-a={act}]', 80); check(f'acción {act}')
        openpanel('#sbPanel'); pg.evaluate("document.querySelector('#sbBody [data-tab=fis]').click()"); pg.wait_for_timeout(80)
        for sel in ['#sbGR', '#sbCol', '#sbLock', '#sbGR', '#sbCol', '#sbLock']: click(sel, 60)
        for v in ['real', '10', '100', '1000', 'auto']: setr('#sbBoost', v)
        click('#sbMat [data-c=\"5\"]'); click('#sbMat [data-c=\"1.9\"]'); check('física del sandbox')
        click('#sbBody [data-a=exorb]', 400); check('modo exacto: órbitas', render=True); go('sb'); check('volver al sandbox')
        openpanel('#sbPanel'); pg.evaluate("document.querySelector('#sbBody [data-tab=fis]').click()"); click('#sbBody [data-a=exfun]', 400); check('modo exacto: forma del espacio', render=True); go('sb')
        click('#sbPick'); pg.evaluate("document.querySelector('#sbListIn [data-p=theia]').click()"); pg.wait_for_timeout(5000); check('Tea desde el selector', render=True)
        click('#sbReset'); click('#sbPlay'); click('#sbPlay'); check('reiniciar y pausar')
        for _ in range(12):  # toques y arrastres sobre la escena
            x, y = random.randint(int(W * .1), int(W * .55)), random.randint(int(H * .2), int(H * .6))
            (pg.touchscreen.tap(x, y) if mobile else pg.mouse.click(x, y)); pg.wait_for_timeout(60)
        check('sandbox toques al azar')

    if part == 'tierra':
        go('geo', True); check('tierra abierta', render=True)
        for d in [0, 8, 35, 410, 700, 2890, 2892, 5149, 5151, 6371]:
            setr('#geoSlider', str(round(d / 6371 * 1000))); pg.wait_for_timeout(350)
            txt = pg.inner_text('#geoBody')
            if 'NaN' in txt or 'undefined' in txt or 'Infinity' in txt: fails.append(f'datos raros a {d} km: {txt[:120]!r}')
            check(f'bajar a {d} km', render=(d in (8, 2892, 6371)))
        st = pg.evaluate("(()=>{const e=document.querySelector('#geoBody [data-v=vs]'); return e && e.textContent})()")
        if not st or 'no pasa' in st: fails.append(f'en el centro la onda S debería existir (núcleo interno sólido): {st}')
        setr('#geoSlider', '700'); pg.wait_for_timeout(350)
        if 'no pasa' not in pg.inner_text('#geoBody'): fails.append('en el núcleo externo la onda S debería decir "no pasa"')
        openpanel('#geoPanel')
        for ch in ['P', 'T', 'g', 'v', 'rho']: click(f'#geoCh [data-ch={ch}]', 120); check(f'gráfico {ch}')
        click('#geoBody [data-a=zoom]'); click('#geoBody [data-a=zoom]')
        pg.evaluate("document.querySelector('#geoBody [data-tab=capas]').click()"); pg.wait_for_timeout(100)
        for k in range(7):
            openpanel('#geoPanel'); pg.evaluate("document.querySelector('#geoBody [data-tab=capas]').click()"); pg.wait_for_timeout(80)
            click(f'#geoBody [data-go]:nth-of-type(1)', 60) if False else pg.evaluate(f"document.querySelectorAll('#geoBody [data-go]')[{k}].click()"); pg.wait_for_timeout(150); check(f'ir a la capa {k}')
        click('#geoPlay'); pg.wait_for_timeout(2500); click('#geoPlay'); check('bajando con play', render=True)
        for sp in ['4', '0.5', '1']: setr('#geoSpeed', sp)
        for m in ['sismo', 'tunel', 'bajar', 'sismo']:
            click(f'#geoTop [data-m={m}]', 300); check(f'modo {m}', render=True)
            for v in ['0', '500', '1000', '300']: setr('#geoSlider', v); pg.wait_for_timeout(120)
            click('#geoPlay'); pg.wait_for_timeout(1500); click('#geoPlay'); check(f'{m} corriendo')
        openpanel('#geoPanel'); click('#geoBody [data-w=P]'); click('#geoBody [data-w=S]'); click('#geoBody [data-w=P]'); click('#geoBody [data-w=S]'); check('ondas P y S')
        sh = pg.evaluate("GEO_UI._GEO.shadow.map(x => x * 180 / Math.PI)")
        if not (90 < sh[0] < 105 and 135 < sh[1] < 150): fails.append(f'sombra de la onda P fuera de rango: {sh}')
        click('#geoTop [data-m=tunel]', 200); setr('#geoSlider', '999'); pg.wait_for_timeout(200); click('#geoPlay'); pg.wait_for_timeout(1500); check('túnel hasta el final')
        t = pg.evaluate("GEO_UI._GEO.tun"); 
        if t['t'] > 2400 or abs(t['x']) > 6.5e6: fails.append(f'túnel raro: {t}')
        for _ in range(8):
            click('#geoTop [data-m=bajar]', 100); x, y = random.randint(int(W * .15), int(W * .6)), random.randint(int(H * .2), int(H * .6))
            if mobile: pg.touchscreen.tap(x, y)
            else: pg.mouse.click(x, y)
            pg.wait_for_timeout(150); check('toque en el corte')
    if part == 'fusion':
        go('bbh', True); pg.wait_for_timeout(1500); check('fusión abierta', render=True)
        for pid in ['gw150914', 'gw190521', 'gw190814', 'iguales', 'supermasivos', 'gw150914']:
            openpanel('#bbhPanel'); pg.evaluate("document.querySelector('#bbhBody [data-tab=sistema]').click()"); pg.wait_for_timeout(80)
            click(f'#bbhBody [data-p={pid}]', 200)
            for v in ['0', '300', '850', '950', '990', '1000']:
                setr('#bbhSlider', v); pg.wait_for_timeout(120)
                for tab in ['ahora', 'final']:
                    pg.evaluate(f"document.querySelector('#bbhBody [data-tab={tab}]').click()"); pg.wait_for_timeout(300)
                    txt = pg.inner_text('#bbhBody')
                    if 'NaN' in txt or 'undefined' in txt or 'Infinity' in txt: fails.append(f'{pid} en {v}: datos raros {txt[:160]!r}')
                check(f'{pid} en {v}', render=(v in ('300', '990')))
        pg.evaluate("document.querySelector('#bbhBody [data-tab=sistema]').click()"); pg.wait_for_timeout(100)
        for sid, vals in [('#bbM1', ['0', '1', '2.4']), ('#bbM2', ['0', '0.5', '2.4']), ('#bbD', ['1', '2.6', '4.3'])]:
            for v in vals: setr(sid, v); pg.wait_for_timeout(250); check(f'deslizador {sid}={v}')
        pg.wait_for_timeout(300); txt = pg.inner_text('#bbhBody')
        if 'NaN' in txt: fails.append('sistema a medida con NaN')
        pg.evaluate("document.querySelector('#bbhBody [data-tab=ahora]').click()"); pg.wait_for_timeout(100)
        click('#bbhBody [data-a=snd]', 300); click('#bbhBody [data-a=waves]'); click('#bbhBody [data-a=near]'); click('#bbhBody [data-a=waves]'); check('sonido y vistas', render=True)
        click('#bbhPlay'); pg.wait_for_timeout(1500); click('#bbhPlay'); for_sp = [setr('#bbhSpeed', x) for x in ['4', '0.5', '1']]; check('reproducir')
        if pg.evaluate("isNaN(BBH_UI._BB.ph)"): fails.append('fase NaN')
    if part == 'vida':
        sweep('vida', 'stl')
        go('vida'); openpanel('#stlPanel'); pg.evaluate("document.querySelector('#stlBody [data-m=estrella]').click()"); pg.wait_for_timeout(100)
        pg.evaluate("document.querySelector('#stlBody [data-p=\"1\"]').click()"); setr('#stlSlider', '1000'); pg.wait_for_timeout(400)
        if 'Enana blanca' not in pg.inner_text('#stlBody'): fails.append('el Sol no termina como enana blanca')
        b = pg.locator('#stlBody [data-ana]').first
        if b.count(): b.click(); pg.wait_for_timeout(500); check('de la estrella a la anatomía')
        if pg.evaluate("ANATOMY_UI._bodies[ANATOMY_UI._A.idx].id") != 'enana_blanca': fails.append('no abrió la enana blanca en anatomía')
        go('vida'); openpanel('#stlPanel'); pg.evaluate("document.querySelector('#stlBody [data-p=\"45\"]').click()"); setr('#stlSlider', '1000'); pg.wait_for_timeout(400)
        b = pg.locator('#stlBody [data-sec=bh]').first
        if not b.count(): fails.append('la estrella muy masiva no ofrece ir al agujero negro')
        else: b.click(); pg.wait_for_timeout(500); check('de la estrella al agujero negro')
    if part == 'relojes':
        sweep('relojes', 'clk')
        go('relojes'); openpanel('#clkPanel'); pg.evaluate("document.querySelector('#clkBody [data-tab=gemelos]').click()"); pg.wait_for_timeout(100)
        pg.evaluate("document.querySelector('#clkBody [data-d=\"4.24\"]').click()"); pg.evaluate("document.querySelector('#clkBody [data-mode=const]').click()"); pg.wait_for_timeout(100)
        pg.evaluate('CLK_UI._CK.b = 0.8'); pg.wait_for_timeout(400)
        t = pg.inner_text('#clkBody')
        if '10,6 años' not in t or '6,36 años' not in t: fails.append('gemelos a Próxima a 0,8c no da 10,6 y 6,36 años: ' + t[:200])
        pg.evaluate("document.querySelector('#clkBody [data-tab=gps]').click()"); pg.wait_for_timeout(100); pg.evaluate("document.querySelector('#clkBody [data-alt=\"20200\"]').click()"); pg.wait_for_timeout(300)
        if '+38,5' not in pg.inner_text('#clkBody'): fails.append('el GPS no da +38,5 µs/día')
    if part == 'carga':
        sweep('carga', 'kn')
        go('carga'); openpanel('#knPanel')
        for i in range(5):
            pg.evaluate(f"document.querySelectorAll('#knBody [data-p]')[{i}].click()"); pg.wait_for_timeout(250); check(f'agujero tipo {i}', render=(i == 4))
        setr('#knA', '0.9999'); setr('#knQ', '0.9999'); pg.wait_for_timeout(300)
        s = pg.evaluate("KN_UI._KN.a ** 2 + KN_UI._KN.Q ** 2")
        if s > 0.99991: fails.append(f'se pudo pasar del límite a²+Q²: {s}')
        pg.evaluate("document.querySelectorAll('#knBody [data-p]')[0].click()"); pg.wait_for_timeout(300)
        if '10,39' not in pg.inner_text('#knBody').split('Ancho de la sombra')[1][:40]: fails.append('Schwarzschild no da sombra de 10,39')
    if part == 'sonda':
        sweep('sonda', 'prb')
        go('sonda'); openpanel('#prbPanel'); pg.evaluate("document.querySelector('#prbBody [data-v2=nave]').click()"); pg.wait_for_timeout(100)
        setr('#prbSlider', '1000'); pg.wait_for_timeout(400); t = pg.inner_text('#prbBody')
        if 'infrarrojo' not in t and 'microondas' not in t and 'radio' not in t: fails.append('al final el último pulso no está corrido al infrarrojo o más')
        if pg.evaluate("PRB_UI._PR.view") != 'nave': fails.append('vista incorrecta')
    if part == 'tours':
        ids = pg.evaluate("TOURS.list.map(t => t.id)")
        for tid in ids:
            n = pg.evaluate(f"TOURS.list.find(t => t.id === '{tid}').steps.length")
            if tid == ids[0]:
                pg.click('#menuBtn'); pg.wait_for_timeout(200); click('#menuTours', 300); click(f'#tourListIn [data-tour={tid}]', 900)
            else: pg.evaluate(f"TOURS.start('{tid}')"); pg.wait_for_timeout(900)
            for k in range(n):
                want = pg.evaluate(f"TOURS.list.find(t => t.id === '{tid}').steps[{k}].s"); sec = pg.evaluate("document.body.dataset.sec")
                if sec != want: fails.append(f'recorrido {tid} paso {k}: abrió {sec} en vez de {want}')
                if not pg.is_visible('#tour'): fails.append(f'recorrido {tid} paso {k}: no se ve la tarjeta')
                check(f'recorrido {tid} paso {k}', render=(k % 2 == 0))
                if k == 1: click('#tourPrev', 700); click('#tourNext', 700)
                if k < n - 1: click('#tourNext', 900)
            click('#tourMin', 100); click('#tourMin', 100); click('#tourNext', 400)
            if pg.is_visible('#tour'): fails.append(f'recorrido {tid}: Terminar no cerró la tarjeta')
            if not pg.is_visible('#menu'): fails.append(f'recorrido {tid}: al terminar no volvió al selector')
            pg.click('#menuClose') if pg.is_visible('#menuClose') else None; pg.wait_for_timeout(200)
        pg.evaluate("TOURS.start('tiempo')"); pg.wait_for_timeout(600); click('#tourClose', 200)
        if pg.is_visible('#tour'): fails.append('la × no cerró el recorrido')
        pg.goto('file:///home/claude/dist/index.html'); pg.wait_for_timeout(1200)
        if pg.evaluate("document.querySelectorAll('#homeTours [data-tour]').length") != len(ids): fails.append('faltan recorridos en el inicio')
        click('#homeTours [data-tour=gravedad]', 900); check('recorrido desde el inicio', render=True)
        if pg.evaluate("document.body.dataset.sec") != 'sb' or pg.is_visible('#home'): fails.append('el recorrido desde el inicio no abrió el sandbox')
    if part == 'comparar':
        sweep('comparar', 'cmp', rounds=1)
        go('comparar'); openpanel('#cmpPanel')
        bad = pg.evaluate("[...document.querySelectorAll('#cmpA option')].map(o => { const p = CMP_UI._props(CMP_UI._find(o.value)); return isFinite(p.M) && p.M > 0 && isFinite(p.g) && isFinite(p.v) ? null : o.value; }).filter(Boolean)")
        if bad: fails.append(f'astros sin datos válidos: {bad}')
        ids = pg.evaluate("[...document.querySelectorAll('#cmpA option')].map(o => o.value)")
        for i in range(0, len(ids), 3):
            pg.select_option('#cmpA', ids[i]); pg.select_option('#cmpB', ids[(i * 7 + 5) % len(ids)]); pg.wait_for_timeout(150)
            t = pg.inner_text('#cmpBody')
            if 'NaN' in t or 'undefined' in t or 'Infinity' in t: fails.append(f'comparar {ids[i]}: datos raros')
            check(f'comparar {ids[i]}', render=(i % 15 == 0))
        g = pg.evaluate("CMP_UI._props(CMP_UI._find('tierra')).g")
        if abs(g - 9.81) > 0.05: fails.append(f'gravedad de la Tierra {g}')
        click('#cmpBody [data-a=swap]'); click('#cmpBody [data-a=anaA]', 500)
        if pg.evaluate("document.body.dataset.sec") != 'ana': fails.append('Ver por dentro no abrió Anatomía')
    if part == 'inicio':
        pg.goto('file:///home/claude/dist/index.html'); pg.wait_for_timeout(1200)
        if not pg.is_visible('#home'): fails.append('sin hash no aparece la página de inicio')
        check('inicio', render=True)
        if pg.evaluate("document.querySelectorAll('#homeQuick [data-go]').length") < 8: fails.append('faltan accesos directos en el inicio')
        if not pg.evaluate("!!document.querySelector('#homeO') && document.querySelector('#homeO').width > 20"): fails.append('la O de agujero negro no se dibujó')
        click('#homeQuick [data-go=bbh]', 600); check('acceso directo desde el inicio', render=True)
        if pg.evaluate('document.body.dataset.sec') != 'bbh': fails.append('el acceso directo no abrió la fusión')
        pg.click('#menuBtn'); pg.wait_for_timeout(200); click('#menuHome', 300)
        click('#homeGo', 300)
        if not pg.is_visible('#menu') or pg.is_visible('#home'): fails.append('Empezar no lleva al selector')
        pg.click('#menuGrid [data-go=geo]'); pg.wait_for_timeout(400); check('del selector a la Tierra')
        pg.goto('file:///home/claude/dist/index.html'); pg.wait_for_timeout(1200)
        if not pg.is_visible('#homeLast') or 'Tierra' not in pg.inner_text('#homeLast').replace('\n', ' '): fails.append('no ofrece seguir en la última sección')
        click('#homeLast', 400); check('seguir donde estaba')
        if pg.evaluate("document.body.dataset.sec") != 'geo': fails.append('Seguir no abrió la última sección')
        pg.click('#menuBtn'); pg.wait_for_timeout(200); click('#menuHome', 300)
        if not pg.is_visible('#home'): fails.append('Inicio del menú no muestra la página de inicio')
        click('#homeAbout', 400); check('de inicio a Acerca de')
        if pg.evaluate("document.body.dataset.sec") != 'about': fails.append('el enlace de inicio no abrió Acerca de')
        pg.goto('file:///home/claude/dist/index.html#menu'); pg.reload(); pg.wait_for_timeout(900)
        if not pg.is_visible('#menu') or pg.is_visible('#home'): fails.append('#menu debería abrir directo el selector')
        pg.goto('file:///home/claude/dist/index.html#bh'); pg.reload(); pg.wait_for_timeout(900)
        if pg.is_visible('#home'): fails.append('con una sección en la dirección no debería mostrar el inicio')
    if part == 'paneles':  # tocar pestañas de una sección no tiene que vaciar los paneles de otra
        for t in ['pView', 'pDisk', 'pHole', 'pData']: openpanel('#panel'); click(f'#panel [data-pane={t}]', 60)
        for sec, sel in [('sb', '#sbBody'), ('solar', '#sbBody'), ('ana', '#anaBody'), ('ns', '#nsBody'), ('lab', '#labPanel .pane')]:
            go(sec, True); openpanel('#sbPanel'); openpanel('#anaPanel'); openpanel('#nsPanel'); openpanel('#labPanel'); pg.wait_for_timeout(300)
            hgt = pg.evaluate(f"(()=>{{const e=document.querySelector('{sel}'); return e.hidden ? 0 : e.getBoundingClientRect().height}})()")
            if hgt < 40: fails.append(f'panel vacío en {sec} después de usar las pestañas del agujero negro')
            check(f'panel de {sec}')
    if part == 'solar':
        go('solar', True); check('sistema solar abierto', render=True)
        names = pg.evaluate("SB_UI._SB.w.B.map(b => b.name)")
        if len(names) != 11: fails.append(f'sistema solar: {len(names)} astros {names}')
        for sp in ['0.0417', '1', '30', '365', '5']: setr('#ssSpeed', sp); pg.wait_for_timeout(150)
        for b in ['#ssScale', '#ssOrb', '#ssScale', '#ssOrb', '#sbGrid', '#sbGrid']: click(b, 80)
        check('controles del sistema solar', render=True)
        openpanel('#sbPanel'); pg.evaluate("document.querySelector('#sbBody [data-tab=fecha]').click()"); pg.wait_for_timeout(100)
        for j in range(6):
            pg.evaluate(f"document.querySelector('#ssJumps [data-j=\"{j}\"]').click()"); pg.wait_for_timeout(150); check(f'salto {j}')
        # en la oposición de Marte, Sol-Tierra-Marte alineados en la escena
        pg.evaluate("document.querySelector('#ssJumps [data-j=\"1\"]').click()"); pg.wait_for_timeout(200)
        ang = pg.evaluate("(()=>{const B=SB_UI._SB.w.B, e=B.find(b=>b.name==='Tierra'), m=B.find(b=>b.name==='Marte'); let d=Math.abs(Math.atan2(e.z,e.x)-Math.atan2(m.z,m.x))*180/Math.PI; if(d>180)d=360-d; return d;})()")
        if ang > 1.5: fails.append(f'oposición de Marte desalineada en la escena: {ang:.2f}°')
        pg.fill('#ssDate', '1969-07-20'); pg.dispatch_event('#ssDate', 'change'); pg.wait_for_timeout(150); check('fecha elegida a mano')
        if '1969' not in pg.inner_text('#sbTimeL'): fails.append('la fecha no se aplicó: ' + pg.inner_text('#sbTimeL'))
        click('#ssToday'); check('volver a hoy')
        for name in ['Sol', 'Tierra', 'Luna', 'Saturno', 'Plutón']:
            pg.evaluate(f"(()=>{{const S=SB_UI._SB; S.sel=S.w.B.find(b=>b.name==='{name}'); S.tab='astro';}})()"); openpanel('#sbPanel')
            pg.evaluate("document.querySelector('#sbBody [data-tab=astro]').click()"); pg.wait_for_timeout(500)
            txt = pg.inner_text('#sbBody')
            if name not in txt or 'NaN' in txt or 'undefined' in txt: fails.append(f'ficha de {name} rara: {txt[:160]!r}')
            check(f'ficha {name}')
        click('#sbBody [data-a=ana]', 500); check('del sistema solar a la anatomía', render=True)
        cur = pg.evaluate("ANATOMY_UI._bodies[ANATOMY_UI._A.idx].id")
        if cur != 'pluton': fails.append(f'anatomía abrió {cur} en vez de pluton')
        go('solar', True); openpanel('#sbPanel'); pg.evaluate("document.querySelector('#sbBody [data-tab=fecha]').click()"); pg.wait_for_timeout(80)
        click('#sbBody [data-a=tosb]', 600); check('del sistema solar al sandbox', render=True)
        n = pg.evaluate("SB_UI._SB.w.B.length")
        if n != 10: fails.append(f'el sandbox recibió {n} astros')
        pg.wait_for_timeout(3000)
        o = pg.evaluate("(()=>{const S=SB_UI._SB, t=S.w.B.find(b=>b.name==='Tierra'); return t ? S.w.orbit(t) : null})()")
        if not o or abs(o['a'] - 1) > 0.02 or o['e'] > 0.03: fails.append(f'órbita de la Tierra en el sandbox rara: {o}')
        go('solar'); check('volver al sistema solar'); go('sb'); check('y al sandbox otra vez')
        if pg.evaluate("SB_UI._SB.w.B.length") != 10: fails.append('el sandbox perdió el sistema al ir y volver')
        for _ in range(10):
            go('solar'); x, y = random.randint(int(W * .2), int(W * .8)), random.randint(int(H * .25), int(H * .65))
            if mobile: pg.touchscreen.tap(x, y)
            else: pg.mouse.click(x, y)
            pg.wait_for_timeout(120); check('toque en el sistema solar')
    if part == 'acerca':
        go('about')
        for sid in pg.evaluate("[...document.querySelectorAll('#aboutToc [data-a]')].map(b => b.dataset.a)"):
            if W < 1100: click('#aboutTocBtn', 60)
            pg.evaluate(f"document.querySelector('#aboutToc [data-a={sid}]').click()"); pg.wait_for_timeout(200); check(f'acerca de → {sid}')
        links = pg.evaluate("[...document.querySelectorAll('#aboutBody a')].map(a => a.href)")
        bad = [l for l in links if not l.startswith('https://')]
        if bad: fails.append(f'enlaces que no son https: {bad}')
        print('  enlaces en Acerca de:', len(links))

    if part == 'azar':  # 500 acciones al azar sobre cualquier control visible, con cambios de sección
        for k in range(NAZ):
            if random.random() < 0.06:
                sx = random.choice(SECS); go(sx, via_menu=random.random() < .5)
                if os.environ.get('LOGAZ'): print(k, 'SECCION', sx, flush=True)
                check(f'azar {k}: sección'); continue
            cands = pg.evaluate("""() => [...document.querySelectorAll('button, select, input[type=range], input[type=checkbox]')].filter(e => {
                const r = e.getBoundingClientRect(); if (!r.width || !r.height) return false; if (e.closest('[hidden]')) return false;
                const x = r.left + r.width / 2, y = r.top + r.height / 2; if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false;
                const t = document.elementFromPoint(x, y); return t && (t === e || e.contains(t) || t.contains(e));
              }).map((e, i) => { e.dataset.fz = i; return [i, e.tagName, e.type || '', e.id || '', e.textContent.trim().slice(0, 30)]; })""")
            if not cands: continue
            i, tag, typ, eid, txt = random.choice(cands)
            sel = f'[data-fz="{i}"]'
            try:
                if tag == 'SELECT':
                    n = pg.evaluate(f"document.querySelector('{sel}').options.length"); pg.evaluate(f"(()=>{{const e=document.querySelector('{sel}'); e.selectedIndex={random.randrange(n)}; e.dispatchEvent(new Event('change',{{bubbles:true}}));}})()")
                elif typ == 'range':
                    pg.evaluate(f"(()=>{{const e=document.querySelector('{sel}'); const a=+e.min, b=+e.max; e.value=a+(b-a)*Math.random(); e.dispatchEvent(new Event('input',{{bubbles:true}})); e.dispatchEvent(new Event('change',{{bubbles:true}}));}})()")
                else:
                    pg.locator(sel).first.click(timeout=1500)
            except Exception as ex:
                pass
            pg.wait_for_timeout(90)
            if pg.evaluate("!!document.querySelector('#labProg') && !document.querySelector('#labProg').hidden") and random.random() < .5:
                pg.wait_for_timeout(1500)
            if os.environ.get('LOGAZ'): print(k, pg.evaluate('document.body.dataset.sec'), tag, typ, eid, txt, flush=True)
            check(f'azar {k}: {tag} {eid or txt}', render=(k % 50 == 0))

    if part == 'giro':  # rotar la pantalla en cada sección
        for a in SECS:
            go(a)
            for vw, vh in [(H, W), (W, H), (int(W * .8), int(H * .9)), (W, H)]:
                pg.set_viewport_size({'width': vw, 'height': vh}); pg.wait_for_timeout(350); check(f'rotar {a} a {vw}×{vh}', render=(a != 'about'))

    print(f'== {part} {W}×{H} {"celu" if mobile else "PC"}: {steps} comprobaciones, {len(fails)} fallas')
    for f in fails[:40]: print('  FALLA', f)
    br.close()
