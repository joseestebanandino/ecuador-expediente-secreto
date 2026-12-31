# Ecuador: Expediente Secreto

Videojuego web de investigación y viajes por las 24 provincias del Ecuador. Phaser 3 y JavaScript, sin compilación.

- Jugar: https://joseestebanandino.github.io/ecuador-expediente-secreto/
- Jugar en local: `npm start` y abrir http://localhost:8080
- Pruebas del motor: `npm test`
- Prueba completa en navegador: `python3 -m http.server 8123 &` y `python3 tests/e2e.py` (requiere Playwright)
- Prueba en WebKit (Safari): `tests/webkit.py` (instrucciones en el archivo)
- Averías de imagen provocadas: `python3 tests/averias.py`
- Un solo HTML, que también se abre con doble clic (`JUGAR.html` en el zip): `node herramientas/unico.mjs`

| Carpeta | Contenido |
|---|---|
| `datos/` | Reglas, geografía, casos, personajes y cultura. Todo lo editable está aquí |
| `js/motor.js` | Reglas del juego, sin interfaz |
| `js/main.js` | Interfaz y flujo |
| `js/escenas.js` | Escenas de Phaser: lugar, mapa, viaje, rastros, escondite, arresto y captura |
| `js/paisajes.js`, `js/pincel.js` | Ilustraciones de cada localidad y sus primitivas |
| `js/hitos.js` | Edificios, monumentos y animales reconocibles de cada lugar |
| `js/encuentros.js` | Una escena propia para cada una de las 90 personas interrogadas |
| `js/cine.js` | Personajes, vehículos y paisajes de las secuencias animadas |
| `js/vida.js` | Lo que se mueve en cada localidad: personas, animales, vehículos, clima y luces |
| `js/arte.js` | Retratos y mapa |
| `js/audio.js` | Música y efectos sintetizados |
| `sw.js` | Caché sin conexión. **Suba `VERSION` en cada publicación** |

Los delitos, objetos robados y personajes son ficticios. Fuentes culturales en `FUENTES.md`.
Licencias de terceros: Phaser (MIT), VT323 y Jersey 10 (OFL), Natural Earth (dominio público).
