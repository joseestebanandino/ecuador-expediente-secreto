"""Calcula qué personas de cada ilustración quedan libres (nada pintado encima) y actualiza VIVOS en js/paisajes.js.
Uso: python3 -m http.server 8123 &  python3 herramientas/censo.py   (requiere Playwright). Repítalo si cambia una ilustración."""
import asyncio, json, re
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(); p = await b.new_page(); await p.goto('http://localhost:8123/tests/marco.html')
        v = await p.evaluate("import('/js/paisajes.js').then(m=>Object.fromEntries(Object.keys(m.PAISAJES).map(l=>[l,m.censar(l)])))"); await b.close()
    t = ', '.join(f'{k}: {json.dumps(x)}' for k, x in v.items()); s = open('js/paisajes.js').read()
    s = re.sub(r'export const VIVOS = \{.*?\};', lambda _: 'export const VIVOS = { ' + t + ' };', s); open('js/paisajes.js', 'w').write(s); print(t)
asyncio.run(main())
