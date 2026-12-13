# Agrega una sección nueva con el mismo esqueleto (lienzo, barra con reproducir/deslizador, panel) a todo el proyecto.
import re, sys
R = '/home/claude/'
def add(sid, pre, ui, openflag, files, title, desc, learn, svg, short):
    t = open(R + 'src/index.template.html').read()
    if f'id="{pre}"' not in t:
        t = t.replace('<div id="about" hidden>', f'''<div id="{pre}" hidden>
  <canvas id="{pre}C"></canvas>
  <div id="{pre}Bar"><button id="{pre}Play">▶</button><input id="{pre}Slider" type="range" min="0" max="1000" value="0"><span id="{pre}TimeL"></span><select id="{pre}Speed"><option value="0.5">×0,5</option><option value="1" selected>×1</option><option value="2">×2</option><option value="4">×4</option></select></div>
  <aside id="{pre}Panel">
    <button id="{pre}Grip" aria-label="Abrir o cerrar panel"></button>
    <div id="{pre}Body" class="pane"></div>
  </aside>
</div>

<div id="about" hidden>''', 1)
        tags = ''.join(f'\n<script>/*{k}*/</script>' for k, _ in files)
        t = t.replace('<script>/*ABOUT*/</script>', tags.lstrip('\n') + '\n<script>/*ABOUT*/</script>')
        open(R + 'src/index.template.html', 'w').write(t)
    b = open(R + 'build.py').read()
    for k, fn in files:
        if f"'/*{k}*/'" not in b: b = b.replace("('/*ABOUT*/', 'about.js')", f"('/*{k}*/', '{fn}'), ('/*ABOUT*/', 'about.js')")
    open(R + 'build.py', 'w').write(b)
    css = open(R + 'src/style.css').read()
    if f'#{pre}Panel' not in css:
        a = css.index('/* Fusión de agujeros negros */'); e = css.index('#bbh[hidden]')
        css += '\n' + css[a:e].replace('/* Fusión de agujeros negros */', f'/* {title} */').replace('#bbh', '#' + pre) + f'#{pre}[hidden] {{ display: none; }}\n#{pre}Body .chips button.on, #{pre}Body .sbtabs button.on {{ background: var(--acc); color: #1a1206; }}\n#{pre}Body .ctl label b {{ color: var(--acc); font-weight: 600; }}\n'
        open(R + 'src/style.css', 'w').write(css)
    s = open(R + 'src/shell.js').read()
    if f"id: '{sid}'" not in s:
        s = s.replace("  { id: 'orb', t: 'Órbitas exactas y Penrose', hide: true,", f"""  {{ id: '{sid}', t: {title!r}, d: {desc!r},
    learn: {learn!r},
    p: svg({svg!r}) }},
  {{ id: 'orb', t: 'Órbitas exactas y Penrose', hide: true,""")
        s = s.replace("  if (window.BBH_OPEN) window.BBH_UI.close();", f"  if (window.BBH_OPEN) window.BBH_UI.close();\n  if (window.{openflag}) window.{ui}.close();")
        s = s.replace("  else if (id === 'bbh') window.BBH_UI.open();", f"  else if (id === 'bbh') window.BBH_UI.open();\n  else if (id === '{sid}') window.{ui}.open();")
        s = s.replace("  if (R.cur === 'bbh' && window.BBH_UI) return window.BBH_UI.metrics();", f"  if (R.cur === 'bbh' && window.BBH_UI) return window.BBH_UI.metrics();\n  if (R.cur === '{sid}' && window.{ui}) return window.{ui}.metrics();")
        s = s.replace("const SHORT = { ", f"const SHORT = {{ {sid}: {short!r}, ")
        open(R + 'src/shell.js', 'w').write(s)
    c = open(R + 'test/combos.py').read()
    if f'window.{openflag}' not in c:
        i = c.index('const open = {'); j = c.index('};', i); c = c[:j] + f", {sid}: !!window.{openflag}" + c[j:]
        i = c.index('SECS = ['); j = c.index("'lab',", i); c = c[:j] + f"'{sid}', " + c[j:]
        open(R + 'test/combos.py', 'w').write(c)
