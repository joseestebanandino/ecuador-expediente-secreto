"""Genera datos/mapa.js: cuadrícula 480x270 con el índice de provincia por píxel (RLE).
Fuente: Natural Earth 10m admin-1 (dominio público). Uso: python3 mapa.py ecuador.json salida.js"""
import json, sys
from PIL import Image, ImageDraw
W, H = 480, 270
ORDEN = ['Esmeraldas','Manabi','Santa Elena','Guayas','Los Rios','El Oro','Santo Domingo de los Tsáchilas',
 'Carchi','Imbabura','Pichincha','Cotopaxi','Tungurahua','Bolivar','Chimborazo','Cañar','Azuay','Loja',
 'Sucumbios','Orellana','Napo','Pastaza','Morona Santiago','Zamora Chinchipe','Galápagos']
IDS = ['esmeraldas','manabi','santaelena','guayas','losrios','eloro','santodomingo','carchi','imbabura','pichincha','cotopaxi',
 'tungurahua','bolivar','chimborazo','canar','azuay','loja','sucumbios','orellana','napo','pastaza','morona','zamora','galapagos']
def xy(lon, lat):
    if lon < -85: return 18 + (lon + 91.75) * 46, 22 + (0.75 - lat) * 46
    return 226 + (lon + 81.1) * 41, 3 + (1.47 - lat) * 41
LUG = dict(quito=(-78.51,-.22),latacunga=(-78.62,-.93),pujili=(-78.697,-.957),otavalo=(-78.26,.23),ibarra=(-78.12,.35),urcuqui=(-78.2,.42),yachay=(-78.17,.40),
 ambato=(-78.62,-1.24),riobamba=(-78.65,-1.67),guaranda=(-79.0,-1.59),babahoyo=(-79.53,-1.8),tulcan=(-77.72,.81),nuevaloja=(-76.89,.085),
 coca=(-76.99,-.46),tena=(-77.81,-.99),puyo=(-78.0,-1.48),macas=(-78.12,-2.31),zamora=(-78.95,-4.07),loja=(-79.2,-4.0),cuenca=(-79.0,-2.9),
 ingapirca=(-78.87,-2.545),machala=(-79.96,-3.26),zaruma=(-79.61,-3.69),guayaquil=(-79.89,-2.19),santaelena=(-80.86,-2.23),
 montecristi=(-80.66,-1.05),santodomingo=(-79.17,-.25),esmeraldas=(-79.65,.97),baquerizo=(-89.61,-.9),ayora=(-90.31,-.74))
AJUSTE = dict(pujili=(-9,2),latacunga=(3,0),ibarra=(8,1),urcuqui=(-10,-4),yachay=(1,-6),otavalo=(-1,2),zamora=(5,0),loja=(-4,0),coca=(0,3))
fs = {f['properties']['name']: f['geometry'] for f in json.load(open(sys.argv[1]))}
# OJO: en Natural Earth los nombres de Napo y Tungurahua vienen intercambiados (comprobado por área y posición).
fs['Napo'], fs['Tungurahua'] = fs['Tungurahua'], fs['Napo']
im = Image.new('L', (W, H), 0); d = ImageDraw.Draw(im)
for i, n in enumerate(ORDEN, 1):
    g = fs[n]; ps = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
    for p in ps:
        pts = [xy(*c[:2]) for c in p[0]]
        if n == 'Galápagos' and pts[0][1] < 8: continue
        if len(pts) > 2: d.polygon(pts, fill=i)
px = list(im.tobytes()); out = []; k = 0
while k < len(px):
    j = k
    while j < len(px) and px[j] == px[k]: j += 1
    out.append((px[k], j - k)); k = j
rle = ' '.join(f'{a}:{b:x}' if a else f'{b:x}' for a, b in out)
lug = {k: [round(xy(*v)[0] + AJUSTE.get(k, (0, 0))[0]), round(xy(*v)[1] + AJUSTE.get(k, (0, 0))[1])] for k, v in LUG.items()}
open(sys.argv[2], 'w').write('// Generado por herramientas/mapa.py. No editar a mano.\nexport const ANCHO=480, ALTO=270;\nexport const PROVS=' + json.dumps(IDS) + ';\nexport const PUNTOS=' + json.dumps(lug) + ';\nexport const RLE="' + rle + '";\n')
print(len(rle), len(set(px)) - 1, 'provincias')
