import pathlib
src = pathlib.Path(__file__).parent / 'src'
html = (src / 'index.template.html').read_text()
for key, fn in [('/*CSS*/', 'style.css'), ('/*SHADER*/', 'shader.glsl'), ('/*PHYSICS*/', 'physics.js'), ('/*SIM*/', 'sim.js'), ('/*APP*/', 'app.js'), ('/*LAB*/', 'lab.js'), ('/*EXTRAS*/', 'extras.js'), ('/*ORBITS*/', 'orbits.js'), ('/*ANADATA*/', 'anatomy-data.js'), ('/*ANATOMY*/', 'anatomy.js'), ('/*EPHEM*/', 'ephem.js'), ('/*GEOPHYS*/', 'geo-phys.js'), ('/*GEO*/', 'geo.js'), ('/*BBHPHYS*/', 'bbh-phys.js'), ('/*BBH*/', 'bbh.js'), ('/*GRAVPHYS*/', 'grav-phys.js'), ('/*SANDBOX*/', 'sandbox.js'), ('/*NSPHYS*/', 'ns-phys.js'), ('/*NEUTRON*/', 'neutron.js'), ('/*STARPHYS*/', 'star-phys.js'), ('/*STARS*/', 'stars.js'), ('/*RELPHYS*/', 'rel-phys.js'), ('/*CLOCKS*/', 'clocks.js'), ('/*KNPHYS*/', 'kn-phys.js'), ('/*KNUI*/', 'kn.js'), ('/*PROBEPHYS*/', 'probe-phys.js'), ('/*PROBE*/', 'probe.js'), ('/*COMPARE*/', 'compare.js'), ('/*ABOUT*/', 'about.js'), ('/*HOMEBH*/', 'home-bh.js'), ('/*SHELL*/', 'shell.js'), ('/*TOURS*/', 'tours.js')]:
    html = html.replace(key, (src / fn).read_text())
out = pathlib.Path(__file__).parent / 'dist' / 'index.html'
out.parent.mkdir(exist_ok=True)
out.write_text(html)
print(out, len(html.encode()) // 1024, 'KB')
