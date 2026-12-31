"""Prueba en navegador: juega la campaña completa con clics, provoca fallos y revisa móvil, teclado y modo sin conexión.
Uso: python3 -m http.server 8123 &  python3 tests/e2e.py [carpeta_capturas]   (requiere Playwright)"""
import asyncio, os, re, sys
from playwright.async_api import async_playwright
U = os.environ.get('URL', 'http://localhost:8123/'); OUT = sys.argv[1] if len(sys.argv) > 1 else None
errs = []
def vigilar(p): p.on('pageerror', lambda e: errs.append('JS ' + str(e))); p.on('console', lambda m: errs.append('CON ' + m.text) if m.type == 'error' and 'ERR_INTERNET' not in m.text else None); p.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
async def foto(p, n):
    if OUT: await p.screenshot(path=f'{OUT}/{n}.png')
async def btn(p, t): await p.locator('#capa .fondo').last.get_by_role('button', name=t).first.click()
async def empezar(p, rapido=True, nombre='Lucía'):
    if rapido:
        await p.get_by_role('button', name='Opciones').click(); await p.get_by_label('Velocidad del texto').select_option('0'); await p.get_by_label('Reducir animaciones').check(); await p.keyboard.press('Escape')
    await p.get_by_role('button', name='Comenzar').click(); await p.get_by_label('Nombre').fill(nombre); await p.get_by_label('Procedencia').fill('Loja'); await foto(p, 'perfil'); await p.get_by_role('button', name='Aceptar').click(); await p.wait_for_selector('.casos')
async def pasar(p):
    while await p.locator('.charla').count():
        await p.locator('.charla .btn.pri').click()
async def reto(p, n):
    # El orden de los casos es aleatorio: abre el que está en el puesto n y devuelve cuál es
    b = p.locator('.casos button').nth(n - 1); c = int(await b.get_attribute('data-caso')); await b.click(); await p.wait_for_selector('.charla'); return c
async def viajar(p, nombre):
    await p.click('#cmd2'); await p.wait_for_selector('.destino'); await p.locator('.destino').filter(has=p.locator('span', has_text=re.compile('^' + re.escape(nombre)))).first.click(); await p.locator('.pie .btn').click(); await cine(p)
async def cine(p):
    # Las secuencias (viaje, persecución, arresto) se encadenan: espera a que termine la última
    while True:
        await p.wait_for_selector('.cine', state='detached'); await p.wait_for_timeout(90)
        if not await p.locator('.cine').count(): return
async def interrogar(p, fotos=False):
    # Quién sabe qué es aleatorio: se pregunta a los tres. Devuelve (testigos con rumbo, testigos con señas)
    r = [[], []]; await p.click('#cmd3'); await p.wait_for_selector('.lugar'); assert await p.locator('.lugar').count() == 3 and not await p.locator('.lugar .lupa').count()
    if fotos: await foto(p, 'lugares')
    for i in range(3):
        await p.locator('.lugar').nth(i).click(); await p.wait_for_selector('.encuentro .marco canvas'); assert ', en ' in await p.locator('.encuentro canvas').get_attribute('aria-label')
        for j, q in enumerate(['Hacia dónde', 'Cómo era']):
            await p.evaluate("document.querySelector('#aviso').textContent=''"); await btn(p, q)
            if 'Nueva' in await p.locator('#aviso').inner_text(): r[j].append(i)
        await btn(p, 'Cuénteme')
        if fotos and i == 0: await foto(p, 'charla')
        await btn(p, 'Otros lugares')
    assert await p.locator('.escena .marco canvas').count(); await p.keyboard.press('Escape'); return r
async def orden(p, d):
    await p.click('#cmd4'); await buscar(p, d['senas']); assert await p.locator('#resultado .ficha').count() == 1; await btn(p, 'Emitir orden'); assert await p.locator('.alerta.bien', has_text=d['alias']).count(); await p.keyboard.press('Escape')
patrones = set()
async def buscar(p, senas):
    await p.get_by_role('tab', name='Base de datos').click()
    for k in ['sexo', 'cabello', 'rasgo', 'aficion', 'gusto', 'objeto']: await p.locator(f'select[data-cat={k}]').select_option(senas.get(k, ''))
    await btn(p, 'Buscar coincidencias')
async def datos(p, n): return await p.evaluate("""async n=>{const M=await import('./js/motor.js'),G=await import('./datos/geografia.js'),P=await import('./datos/personajes.js');const c=M.caso(n);return {ruta:c.ruta.map(l=>[l,G.LOCALIDADES[l].n]),alias:P.SOSPECHOSOS[c.culpable].alias,senas:P.SOSPECHOSOS[c.culpable].r}}""", n)
fugas = []
async def resolver(p, n, fotos=False):
    caso = await reto(p, n); assert (caso == 7) == (n == 7); assert f'Caso {n}:' in await p.locator('#capa').inner_text()
    # La fuga se prueba en el caso 2, toque cuando toque: en otros no queda plazo si además se pregunta todo a todos
    fuga = caso == 2; fotos = fotos and not fuga; fuga and fugas.append(caso)
    if fotos: await p.wait_for_timeout(200); await foto(p, 'intro')
    await pasar(p); d = await datos(p, caso); R = d['ruta']
    for k in range(len(R) - 1):
        rumbo, senas = await interrogar(p, fotos and k == 0); assert rumbo, 'nadie sabe el rumbo'; patrones.add((tuple(rumbo), tuple(senas)))
        if k == len(R) - 2 and not fuga:
            await orden(p, d)
            if fotos: await p.click('#cmd4'); await p.get_by_role('tab', name='Fichas').click(); await foto(p, 'terminal'); await p.keyboard.press('Escape')
        if fotos and k == 1: await p.click('#cmd2'); await p.wait_for_timeout(300); await foto(p, 'mapa'); await p.keyboard.press('Escape'); await foto(p, 'panel')
        await viajar(p, R[k + 1][1]); await pasar(p)
    if fuga:
        # Sin orden: la policía no puede detener, la persona huye y hay que seguirla con la orden
        await p.click('.cerco'); await btn(p, 'sin orden'); await cine(p); assert await p.get_by_role('heading', name='ha escapado').count(); await foto(p, 'escape'); await pasar(p); assert not await p.locator('.cerco').count()
        await interrogar(p); await orden(p, d); await p.click('#cmd2'); t = (await p.locator('.cols .de-destino').last.inner_text()).split('\n')[-1]
        dest = await p.evaluate("""async t=>{const P=(await import('./datos/pistas.js')).PISTAS,G=await import('./datos/geografia.js');const l=Object.keys(P).find(k=>P[k].some(x=>t.includes(x)));return G.LOCALIDADES[l].n}""", t); await p.keyboard.press('Escape'); await viajar(p, dest); await pasar(p); print('  escapó a', dest)
    await p.click('.cerco'); await cine(p); await p.wait_for_timeout(300)
    if fotos: await foto(p, 'captura')
    if not fuga and n == 3: assert await p.locator('.marco canvas').count()
    if fuga: await btn(p, 'Leer el informe'); assert await p.get_by_text('Fugas sin orden').count(); pts = await p.locator('.puntos dd').last.inner_text(); await btn(p, 'Continuar'); await pasar(p); await btn(p, 'Ir al tablero'); return int(pts)
    await btn(p, 'Leer el informe'); 
    if fotos: await foto(p, 'informe')
    pts = await p.locator('.puntos dd').last.inner_text(); await btn(p, 'Continuar'); await pasar(p)
    await btn(p, 'Responder')
    for _ in range(3): await p.locator('.preguntas .btn').first.click(); await btn(p, 'Siguiente')
    await btn(p, 'Terminar'); return int(pts)
async def desborde(p, donde):
    r = await p.evaluate("""()=>{const w=innerWidth,m=[];if(document.documentElement.scrollWidth>w+1)m.push('página '+document.documentElement.scrollWidth);document.querySelectorAll('button,p,h1,h2,h3,li,dd,span,small,em').forEach(e=>{const r=e.getBoundingClientRect();if(r.width&&(r.right>w+1||r.left<-1)&&!e.closest('#aviso')&&!e.closest('#taller'))m.push(e.tagName+' '+e.textContent.slice(0,30))});document.querySelectorAll('button').forEach(e=>{if(e.offsetParent&&(e.scrollWidth>e.clientWidth+2))m.push('corte '+e.textContent.slice(0,30));const r=e.getBoundingClientRect();if(e.offsetParent&&r.height<34)m.push('pequeño '+e.textContent.slice(0,30))});return m.slice(0,5)}""")
    if r: errs.append(f'{donde}: {r}')
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch()
        # 1. Campaña completa
        c = await b.new_context(viewport={'width': 1280, 'height': 720}, service_workers='block'); p = await c.new_page(); vigilar(p); await p.goto(U); await p.wait_for_selector('.portada'); await empezar(p); await foto(p, 'tablero')
        await p.evaluate("window.__v=new Set();setInterval(()=>{const h=document.querySelector('.cine h2');h&&__v.add(h.textContent)},40)")
        for n in range(1, 8): print('caso', n, await resolver(p, n, fotos=n == 1), 'puntos')
        assert fugas
        print('combinaciones de testigos vistas:', len(patrones)); assert len(patrones) > 6
        vistas = await p.evaluate('[...__v]'); assert 'Pasó por aquí' in vistas and 'Alguien se esconde' in vistas, vistas; print('rastros y escondite vistos')
        assert await p.get_by_text('Campaña completada').count(); await foto(p, 'final'); await btn(p, 'Volver al tablero'); assert await p.locator('.casos .hecho').count() == 7
        # 2. Repetición sin introducción, orden equivocada, ayuda y plazo agotado
        await p.locator('.casos [data-caso="2"]').click(); await p.wait_for_selector('.charla'); assert await p.locator('.charla .cuenta').inner_text() == '1 / 1'; await pasar(p)
        await p.click('#cmd4'); await buscar(p, {'sexo': 'hombre'}); assert await p.locator('#resultado .ficha').count() > 3 and not await p.get_by_role('button', name='Emitir orden').count(); await buscar(p, {'sexo': 'mujer', 'cabello': 'rojizo', 'objeto': 'radio'}); assert await p.get_by_text('Ninguna ficha').count(); await buscar(p, {'sexo': 'hombre', 'cabello': 'negro', 'objeto': 'llavero', 'rasgo': 'gafas'}); await btn(p, 'Emitir orden'); assert await p.get_by_text('El juez pide').count(); await p.get_by_role('tab', name='Ayuda').click(); await btn(p, 'Pedir el rastreo'); assert 'Montecristi' in await p.locator('#ayuda-t').inner_text(); await p.keyboard.press('Escape')
        for i in range(60):
            if await p.get_by_text('El rastro se enfrió').count(): break
            await p.click('#cmd2'); await p.locator('.destino').first.click(); await p.locator('.pie .btn').click(); await btn(p, 'Saltar'); await cine(p); await pasar(p)
        assert await p.get_by_text('El rastro se enfrió').count(); await foto(p, 'fracaso'); await btn(p, 'Reintentar'); await pasar(p); assert await p.locator('.juego').count()
        # 2b. Secuencias con animación completa, sin saltarlas
        c2 = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, service_workers='block'); q = await c2.new_page(); vigilar(q); await q.goto(U); await q.wait_for_selector('.portada'); await q.get_by_role('button', name='Comenzar').click(); await q.get_by_role('button', name='Aceptar').click(); caso = await reto(q, 1)
        while await q.locator('.charla').count(): await q.locator('.charla .btn.pri').click()
        sitios = (await datos(q, caso))['ruta'][1:]; ult = len(sitios) - 1
        for i, (_, nom) in enumerate(sitios):
            await q.click('#cmd2'); await q.locator('.destino', has_text=nom).first.click(); await q.locator('.pie .btn').click(); await q.wait_for_selector('.cine'); await q.wait_for_timeout(1500 if i in (0, ult) else 200)
            if i == 0: await foto(q, 'movil-viaje')
            if i < ult: await btn(q, 'Saltar')
            else:
                await q.wait_for_selector('.cine h2:has-text("esconde")', timeout=12000); await q.wait_for_timeout(5000); await foto(q, 'movil-escondite')
            await cine(q)
            while await q.locator('.charla').count(): await q.locator('.charla .btn.pri').click()
        await q.click('.cerco'); await btn(q, 'sin orden'); await q.wait_for_timeout(3000); await foto(q, 'movil-arresto'); await cine(q); assert await q.get_by_role('heading', name='ha escapado').count(); await c2.close(); print('animaciones completas ok')
        # 3. Nada persistido
        s = await p.evaluate("async()=>[localStorage.length,sessionStorage.length,document.cookie,(await indexedDB.databases?.()||[]).length]"); assert s == [0, 0, '', 0], s
        await c.close()
        # 4. Teclado y audio
        c = await b.new_context(viewport={'width': 1024, 'height': 768}, service_workers='block'); p = await c.new_page(); vigilar(p); await p.goto(U); await p.wait_for_selector('.portada'); await empezar(p)
        await p.keyboard.press('Tab'); await p.locator('.casos button').first.focus(); await p.keyboard.press('Enter')
        while await p.locator('.charla').count(): await p.keyboard.press('Enter')
        await p.keyboard.press('3'); await p.wait_for_selector('.lugar'); await p.keyboard.press('1'); await p.wait_for_selector('.preguntas'); await p.keyboard.press('1'); await p.keyboard.press('Escape'); assert await p.locator('.fondo').count() == 0
        await p.keyboard.press('2'); await p.keyboard.press('1'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Escape'); await p.keyboard.press('h'); assert await p.get_by_role('heading', name='Instrucciones').count(); await p.keyboard.press('Escape')
        a = await p.evaluate("async()=>{const {audio}=await import('./js/audio.js');await new Promise(r=>setTimeout(r,300));return audio.estado()}"); assert a['ctx'] == 'running' and a['pista'] in ('sierra', 'costa', 'amazonia', 'galapagos'), a; await c.close(); print('teclado y audio ok', a['pista'])
        # 5. Tamaños
        for nom, w, h, k in [('movil', 390, 844, 1), ('movil-chico', 360, 640, 1), ('movil-h', 844, 390, 1), ('tableta', 820, 1180, 1), ('tableta-h', 1180, 820, 1), ('movil-letra', 390, 844, 1.35)]:
            c = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, has_touch=True, is_mobile=True, service_workers='block'); p = await c.new_page(); vigilar(p); await p.goto(U); await p.wait_for_selector('.portada'); await p.wait_for_timeout(300); await foto(p, nom + '-portada'); await desborde(p, nom + ' portada')
            if k > 1: await p.get_by_role('button', name='Opciones').tap(); await p.get_by_label('Tamaño del texto').select_option('1.35'); await desborde(p, nom + ' opciones'); await p.locator('.cerrar').tap()
            await empezar(p, nombre='Maximiliano Andrés'); await desborde(p, nom + ' tablero'); await reto(p, 1); await desborde(p, nom + ' intro'); await foto(p, nom + '-intro'); await pasar(p); await p.wait_for_timeout(200); await desborde(p, nom + ' panel'); await foto(p, nom + '-panel')
            await p.locator('#cmd3').tap(); await desborde(p, nom + ' lugares'); await p.locator('.lugar').first.tap(); await btn(p, 'Cuénteme'); await desborde(p, nom + ' charla'); await foto(p, nom + '-charla'); await p.locator('.cerrar').tap()
            await p.locator('#cmd2').tap(); await p.wait_for_timeout(250); await desborde(p, nom + ' mapa'); await foto(p, nom + '-mapa'); await p.locator('.destino').first.tap(); await p.locator('.cerrar').tap()
            await p.locator('#cmd4').tap(); await p.get_by_role('tab', name='Fichas').tap(); await desborde(p, nom + ' terminal'); await p.get_by_role('tab', name='Base de datos').tap(); await desborde(p, nom + ' base'); await foto(p, nom + '-base'); await foto(p, nom + '-terminal'); await c.close()
        print('tamaños revisados')
        # 6. Caché y sin conexión
        c = await b.new_context(viewport={'width': 390, 'height': 844}); p = await c.new_page(); vigilar(p); await p.goto(U); await p.wait_for_selector('.portada'); await p.evaluate("navigator.serviceWorker.ready"); await p.wait_for_function("async()=>{const k=await caches.keys();return k.length===1&&(await (await caches.open(k[0])).keys()).length>=26}")
        await c.set_offline(True); await p.wait_for_timeout(300); assert await p.locator('#red').is_visible(); await p.close(); p = await c.new_page(); vigilar(p); await p.goto(U); await p.wait_for_selector('.portada'); await empezar(p); await reto(p, 1); await pasar(p); assert await p.locator('.juego canvas').count(); await c.set_offline(False); await p.wait_for_timeout(300); assert not await p.locator('#red').is_visible(); await c.close(); print('sin conexión ok')
        await b.close()
    print('ERRORES:', errs or 'ninguno'); sys.exit(bool(errs))
if __name__ == '__main__': asyncio.run(main())
