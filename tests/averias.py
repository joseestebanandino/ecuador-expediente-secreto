"""Averías provocadas: las imágenes deben volver solas y la partida no puede atascarse.
Uso: node herramientas/unico.mjs && python3 -m http.server 8123 &  python3 tests/averias.py"""
import asyncio, sys
from playwright.async_api import async_playwright
import os
U = os.environ.get('URL', 'http://localhost:8123/dist/expediente-secreto.html')
MEM = """(()=>{const L=[],o=document.createElement.bind(document);document.createElement=(t,...a)=>{const e=o(t,...a);if(t==='canvas')L.push(e);return e};const g=HTMLCanvasElement.prototype.getContext;window.__nulos=0;window.__pico=0;HTMLCanvasElement.prototype.getContext=function(...a){const b=L.reduce((s,c)=>s+c.width*c.height*4,0);__pico=Math.max(__pico,b);if(b>TOPE*1e6&&!this.__c){__nulos++;return null}this.__c=1;return g.apply(this,a)}})()"""
PIXELES = "()=>{const c=document.querySelector('.marco canvas');if(!c)return 0;const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,s=new Set();for(let i=0;i<d.length;i+=4004)s.add(d[i]>>4<<8|d[i+1]>>4<<4|d[i+2]>>4);return s.size}"
async def charla(p):
    while await p.locator('.charla').count(): await p.locator('.charla .btn.pri').click()
async def empezar(b, ini=None, **k):
    c = await b.new_context(viewport={'width': 390, 'height': 844}, **k); p = await c.new_page(); p.on('console', lambda m: print('   ', m.text[:170]) if m.text.startswith('Dibujo') else None); p.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
    if ini: await p.add_init_script(ini)
    await p.goto(U); await p.wait_for_selector('.portada'); return p
async def jugar(p): await p.get_by_role('button', name='Comenzar').click(); await p.get_by_role('button', name='Aceptar').click(); await p.locator('.casos button').first.click(); await charla(p); await p.wait_for_timeout(700)
async def viajar(p, i=0):
    await p.click('#cmd2'); await p.locator('.destino').nth(i).click(); await p.locator('.pie .btn').click(); await p.wait_for_selector('.cine'); await p.wait_for_timeout(1200); v = await p.evaluate(PIXELES)
    await p.wait_for_selector('.cine', state='detached', timeout=24000); await charla(p); await p.wait_for_timeout(700); return v, await p.evaluate(PIXELES)
def ok(n, *v): print(n, *v); assert all(x > 20 for x in v), n
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch()
        for tope in (60, 36):
            p = await empezar(b, MEM.replace('TOPE', str(tope))); await jugar(p); r = []
            for i in range(7):
                if await p.get_by_text('El rastro se enfrió').count(): break
                r += await viajar(p, i % 6)
            ok(f'memoria limitada a {tope} MB', *r); print('  lienzos negados', await p.evaluate('__nulos'), 'pico', round(await p.evaluate('__pico') / 1e6), 'MB'); await p.context.close()
        p = await empezar(b); await jugar(p); await p.evaluate("()=>{const f=CanvasRenderingContext2D.prototype.drawImage;let n=3;CanvasRenderingContext2D.prototype.drawImage=function(...a){if(n-->0)throw new Error('avería');return f.apply(this,a)}}"); await p.wait_for_timeout(600); ok('un cuadro falla', *await viajar(p)); await p.context.close()
        p = await empezar(b); await jugar(p); await p.evaluate("()=>{Object.defineProperty(document,'hidden',{get:()=>window.__h,configurable:true});Object.defineProperty(document,'visibilityState',{get:()=>window.__h?'hidden':'visible',configurable:true});window.__h=true;document.dispatchEvent(new Event('visibilitychange'))}"); await p.wait_for_timeout(500); await p.evaluate("window.__h=false"); await p.wait_for_timeout(1600); ok('vuelve de segundo plano sin aviso', *await viajar(p)); await p.context.close()
        p = await empezar(b); await jugar(p); await p.evaluate("()=>{window.requestAnimationFrame=()=>0}"); await p.wait_for_timeout(5000); ok('el navegador no da cuadros', *await viajar(p)); await p.context.close()
        p = await empezar(b, reduced_motion='reduce'); await p.get_by_role('button', name='Encender animaciones').click(); assert not await p.locator('.quietas').count(); await jugar(p); ok('animaciones encendidas a mano', *await viajar(p)); await p.context.close(); await b.close(); print('averías superadas')
if __name__ == '__main__': asyncio.run(main())
