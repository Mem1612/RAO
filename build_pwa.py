# Arma la versión instalable (PWA) en pwa/: misma app + manifiesto, íconos, service worker y KaTeX local para usarla sin internet.
import shutil, pathlib, json, hashlib, re
from PIL import Image, ImageDraw, ImageFilter
root = pathlib.Path(__file__).parent; out = root / 'pwa'
if out.exists(): shutil.rmtree(out)
out.mkdir()
html = (root / 'dist' / 'index.html').read_text()
head = '''<link rel="manifest" href="manifest.webmanifest">
<meta name="theme-color" content="#05060a">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="RAO">
<link rel="apple-touch-icon" href="icons/icon-180.png">
<link rel="icon" type="image/png" href="icons/icon-192.png">
<script>window.RAO_KATEX_BASE = 'katex/';</script>
'''
html = html.replace('</title>', '</title>\n' + head, 1)
reg = '''<script>
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
</script>
</body>'''
html = html.replace('</body>', reg, 1)
(out / 'index.html').write_text(html)
# KaTeX local (fuentes incluidas) para dibujar fórmulas sin conexión
kx = pathlib.Path('/tmp/kx/node_modules/katex/dist')
(out / 'katex').mkdir()
shutil.copy(kx / 'katex.min.js', out / 'katex/katex.min.js'); shutil.copy(kx / 'katex.min.css', out / 'katex/katex.min.css')
shutil.copytree(kx / 'fonts', out / 'katex/fonts', ignore=shutil.ignore_patterns('*.ttf', '*.woff'))
# íconos: agujero negro con anillo de fotones y disco, dibujado con supermuestreo
(out / 'icons').mkdir()
def icon(n, maskable=False):
    S = n * 4; im = Image.new('RGB', (S, S), (5, 6, 10)); d = ImageDraw.Draw(im)
    c = S / 2; k = 0.78 if maskable else 1.0
    glow = Image.new('RGB', (S, S), (0, 0, 0)); g = ImageDraw.Draw(glow)
    g.ellipse([c - .42 * S * k, c - .12 * S * k, c + .42 * S * k, c + .12 * S * k], fill=(255, 120, 40))
    g.ellipse([c - .27 * S * k, c - .27 * S * k, c + .27 * S * k, c + .27 * S * k], fill=(255, 190, 110))
    glow = glow.filter(ImageFilter.GaussianBlur(S * .04)); im = Image.blend(im, glow, .85); d = ImageDraw.Draw(im)
    d.ellipse([c - .40 * S * k, c - .07 * S * k, c + .40 * S * k, c + .07 * S * k], outline=(255, 214, 150), width=int(S * .018))
    d.ellipse([c - .215 * S * k, c - .215 * S * k, c + .215 * S * k, c + .215 * S * k], outline=(255, 236, 200), width=int(S * .02))
    d.ellipse([c - .19 * S * k, c - .19 * S * k, c + .19 * S * k, c + .19 * S * k], fill=(0, 0, 0))
    d.chord([c - .40 * S * k, c - .07 * S * k, c + .40 * S * k, c + .07 * S * k], 0, 180, outline=None, fill=None)
    d.arc([c - .40 * S * k, c - .07 * S * k, c + .40 * S * k, c + .07 * S * k], 0, 180, fill=(255, 170, 90), width=int(S * .03))
    return im.resize((n, n), Image.LANCZOS)
for n in (180, 192, 512): icon(n).save(out / f'icons/icon-{n}.png')
icon(512, True).save(out / 'icons/maskable-512.png')
man = {'name': 'RAO — Research and Observe', 'short_name': 'RAO', 'description': 'Laboratorio de física: agujeros negros, ondas gravitacionales, vida de las estrellas, tiempo relativo, gravedad, sistema solar, interior de la Tierra y anatomía de 46 astros, con explicaciones y fuentes.',
       'lang': 'es-AR', 'start_url': './', 'scope': './', 'display': 'standalone', 'orientation': 'any', 'background_color': '#05060a', 'theme_color': '#05060a',
       'icons': [{'src': 'icons/icon-192.png', 'sizes': '192x192', 'type': 'image/png'}, {'src': 'icons/icon-512.png', 'sizes': '512x512', 'type': 'image/png'},
                 {'src': 'icons/maskable-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'}]}
(out / 'manifest.webmanifest').write_text(json.dumps(man, ensure_ascii=False, indent=1))
files = sorted('./' + str(p.relative_to(out)).replace('\\', '/') for p in out.rglob('*') if p.is_file())
files = ['./'] + [f for f in files if f != './index.html'] + ['./index.html']
ver = hashlib.sha1(''.join((out / f[2:]).read_bytes().hex()[:64] if f != './' else '' for f in files).encode() + html.encode()).hexdigest()[:10]
sw = f'''// Guarda toda la app en el teléfono para que abra sin internet. Cambia de versión al publicar una nueva.
const V = 'rao-{ver}';
const FILES = {json.dumps(files, indent=0)};
self.addEventListener('install', (e) => {{ e.waitUntil(caches.open(V).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); }});
self.addEventListener('activate', (e) => {{ e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())); }});
self.addEventListener('fetch', (e) => {{
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, {{ ignoreSearch: true }}).then((r) => r || fetch(e.request).catch(() => caches.match('./index.html'))));
}});
'''
(out / 'sw.js').write_text(sw)
print('PWA en', out, '·', len(files) + 1, 'archivos · versión', ver)
