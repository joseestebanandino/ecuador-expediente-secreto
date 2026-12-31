"""Prueba en WebKit (familia de motor de Safari) con WebKitGTK: campaña completa y tamaños de iPhone y iPad.
Requiere: apt install webkit2gtk-driver; pip install selenium. Uso: xvfb-run -a -s "-screen 0 1600x1500x24" python3 tests/webkit.py [capturas]"""
import os, sys, time
from selenium import webdriver
from selenium.webdriver.webkitgtk.options import Options
from selenium.webdriver.webkitgtk.service import Service
U = os.environ.get('URL', 'http://localhost:8123/'); OUT = sys.argv[1] if len(sys.argv) > 1 else None
o = Options(); o.binary_location = '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser'; o.add_argument('--automation')
errs = []
def nuevo():
    n = webdriver.WebKitGTK(options=o, service=Service('/usr/bin/WebKitWebDriver')); n.set_script_timeout(20); return n
d = nuevo()
def J(*a): return d.execute_script(*a)
VIS = "e.offsetParent&&!e.closest('[inert]')&&!e.disabled"
def fallos(): return J('return window.__e||[]')
def espera(js, t=10):
    f = time.time() + t
    while time.time() < f:
        r = J('return ' + js)
        if r: return r
        time.sleep(.04)
    if OUT: d.save_screenshot(OUT + '/wk-fallo.png')
    raise AssertionError('No llegó: ' + js + ' ' + str(fallos()))
def clic(css, texto=''):
    e = espera(f"[...document.querySelectorAll({css!r})].find(e=>{VIS}&&e.textContent.includes({texto!r}))"); J("arguments[0].scrollIntoView({block:'center'})", e); e.click()
def foto(n):
    if OUT: time.sleep(.35); d.save_screenshot(f'{OUT}/wk-{n}.png')
VIGILA = "window.__e=[];addEventListener('error',e=>__e.push(e.message));addEventListener('unhandledrejection',e=>__e.push(String(e.reason)))"
AJUSTES = "const s=document.querySelector('.ventana select');s.value='0';s.dispatchEvent(new Event('change'))"
def pasar():
    while J("return !!document.querySelector('.charla')"): clic('.charla .btn.pri')
def datos(n): return d.execute_async_script("""const f=arguments[1];(async()=>{const u=x=>new URL(x,document.baseURI),M=await import(u('js/motor.js')),G=await import(u('datos/geografia.js')),P=await import(u('datos/personajes.js'));const c=M.caso(arguments[0]);return{ruta:c.ruta.map(l=>G.LOCALIDADES[l].n),senas:Object.entries(P.SOSPECHOSOS[c.culpable].r)}})().then(f,e=>f(String(e)))""", n)
def cine():
    while True:
        espera("!document.querySelector('.cine')", 20); time.sleep(.1)
        if J("return !document.querySelector('.cine')"): return
def resolver(n):
    caso = int(J(f"return document.querySelector('.casos li:nth-child({n}) button').dataset.caso")); assert (caso == 7) == (n == 7); clic(f'.casos li:nth-child({n}) button'); espera("document.querySelector('.charla')"); pasar(); c = datos(caso); R = c['ruta']
    for k in range(len(R) - 1):
        clic('#cmd3')
        for i in range(3): clic(f'.lugar:nth-child({i+1})'); espera("document.querySelector('.encuentro .marco canvas')"); clic('.preguntas .btn', 'Hacia'); clic('.preguntas .btn', 'Cómo era'); clic('.preguntas .btn', 'Cuénteme'); clic('.btn', 'Otros lugares')
        clic('.cerrar')
        if k == len(R) - 2: clic('#cmd4'); clic('[role=tab]', 'Base de datos'); [J("const s=document.querySelector(`select[data-cat=${arguments[0]}]`);s.value=arguments[1];s.dispatchEvent(new Event('change'))", *x) for x in c['senas']]; clic('.busqueda .btn'); clic('.btn', 'Emitir orden'); espera("document.querySelector('.alerta.bien')"); clic('.cerrar')
        clic('#cmd2'); e = espera(f"[...document.querySelectorAll('button.destino')].find(b=>b.querySelector('span').textContent.startsWith({R[k+1]!r}))"); J("arguments[0].scrollIntoView({block:'center'})", e); e.click(); clic('.pie .btn'); cine(); espera("document.querySelector('.rotulo h1').textContent===" + repr(R[k+1])); pasar()
    clic('.cerco'); cine(); clic('.btn', 'Leer el informe'); p = J("return [...document.querySelectorAll('.puntos dd')].at(-1).textContent"); clic('.btn', 'Continuar'); pasar(); clic('.btn', 'Ir al tablero'); return p
REV = """const w=innerWidth,H=innerHeight,m=[];if(document.documentElement.scrollWidth>w+1)m.push('ancho '+document.documentElement.scrollWidth+'>'+w);document.querySelectorAll('button,p,h1,h2,h3,li,small,em,canvas').forEach(e=>{const r=e.getBoundingClientRect();if(r.width&&(r.right>w+1||r.left<-1)&&!e.closest('#aviso,#taller'))m.push(e.tagName+' '+e.textContent.slice(0,25))});document.querySelectorAll('.ventana').forEach(v=>{const r=v.getBoundingClientRect();if(r.bottom>H+1||r.top<-1)m.push('ventana fuera')});return m.slice(0,5)"""
def revisar(n):
    r = J(REV)
    if r: errs.append(f'{n}: {r}')
try:
    print(d.capabilities['browserName'], d.capabilities['browserVersion'])
    d.set_window_size(1100, 850); d.get(U); espera("document.querySelector('.portada')", 25); J(VIGILA); clic('.menu .btn', 'Opciones'); J(AJUSTES + ";[...document.querySelectorAll('.ajuste')].find(x=>x.textContent.includes('Reducir animaciones')).querySelector('input').click()"); clic('.cerrar')
    clic('.menu .btn', 'Comenzar'); espera("document.querySelector('[name=nombre]')").send_keys('Lucía'); clic('.formulario .btn')
    for n in range(1, 8): print('caso', n, resolver(n), flush=True)
    espera("document.body.textContent.includes('Campaña completada')"); errs += fallos()
    a = d.execute_async_script("const f=arguments[0];import(new URL('js/audio.js',document.baseURI)).then(m=>setTimeout(()=>f(m.audio.estado()),400))"); print('audio', a['ctx'], a['pista'])
    if a['ctx'] != 'running': errs.append('audio ' + str(a))
    assert J('return localStorage.length+sessionStorage.length+document.cookie.length') == 0
    # La ventana de escritorio tiene un ancho mínimo: los tamaños de iPhone y iPad van dentro de un marco
    for nom, w, h in [('iphone-se', 375, 553), ('iphone', 393, 659), ('iphone-max', 430, 740), ('iphone-h', 734, 340), ('ipad', 820, 1080), ('ipad-h', 1180, 730), ('ipad-mini', 744, 1010), ('ipad-dividido', 375, 1000)]:
        d.quit(); d = nuevo(); d.set_window_size(1300, 1300); d.get(U + 'tests/marco.html'); J(f"const f=document.querySelector('iframe');f.style.cssText='width:{w}px;height:{h}px;border:0';f.src='../index.html'"); d.switch_to.frame(d.find_element('css selector', 'iframe')); espera("document.querySelector('.portada')", 20); J(VIGILA); assert J('return innerWidth') == w
        revisar(nom + ' portada'); foto(nom + '-portada'); clic('.menu .btn', 'Opciones'); revisar(nom + ' opciones'); J(AJUSTES); clic('.cerrar'); clic('.menu .btn', 'Comenzar'); revisar(nom + ' perfil'); foto(nom + '-perfil'); clic('.formulario .btn'); clic('.casos button'); espera("document.querySelector('.charla')"); revisar(nom + ' intro'); pasar(); time.sleep(.2); revisar(nom + ' panel'); J("return document.querySelector('#cmd4').getBoundingClientRect().bottom<=innerHeight+1") or errs.append(nom + ' comandos fuera'); foto(nom + '-panel')
        clic('#cmd3'); clic('.lugar:nth-child(2)'); clic('.preguntas .btn', 'Cuénteme'); revisar(nom + ' charla'); foto(nom + '-charla'); clic('.cerrar'); clic('#cmd2'); time.sleep(.2); revisar(nom + ' mapa'); clic('button.destino'); foto(nom + '-mapa'); clic('.pie .btn'); time.sleep(1.6); revisar(nom + ' viaje'); foto(nom + '-viaje'); clic('.cine .btn', 'Saltar'); cine(); clic('#cmd4'); clic('[role=tab]', 'Fichas'); revisar(nom + ' terminal'); clic('[role=tab]', 'Base de datos'); revisar(nom + ' base'); foto(nom + '-base'); foto(nom + '-terminal'); errs += fallos(); print(nom, 'ok', flush=True)
finally:
    print('ERRORES:', errs or 'ninguno'); d.quit()
sys.exit(bool(errs))
