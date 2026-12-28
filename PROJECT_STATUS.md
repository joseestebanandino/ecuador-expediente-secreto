# Estado del proyecto

**Objetivo:** videojuego educativo de investigación en siete casos por el Ecuador.
**Versión:** v0.1.1. Campaña completa y jugable. **No publicada en GitHub Pages.**
**Último commit funcional y tag estable:** `v0.1.1` (rama `master`).

## Terminado
Etapas 1 a 8 y la caché de la etapa 9: siete casos, villana, seis delincuentes, tres personas de interés, 24 provincias, 29 localidades, 58 fichas ampliadas, mapa, terminal, puntuación, tutorial, preguntas, ocho melodías, accesibilidad y diseño adaptable.

## Probado (Chromium)
- 14 pruebas del motor, incluidas 700 partidas aleatorias.
- Campaña completa con clics reales, orden denegada sin evidencias, ayuda, plazo agotado y reintento.
- Teclado, audio activo, seis tamaños de pantalla y texto grande.
- Sin conexión, reconexión, apertura posterior sin conexión y cambio de versión de la caché.
- Nada guardado en localStorage, sessionStorage, cookies ni IndexedDB.

## Sin probar
- Firefox, Safari/iOS y Edge: sus motores no se pudieron instalar en el entorno. Tampoco hay prueba en dispositivos físicos ni escucha humana de la música.
- Duración real de los casos (15 a 25 minutos es una estimación).

## Pendiente
1. Repositorio personal: la sesión no puede crearlo. Subir `master`, `develop` y tags; activar Pages; comprobar la URL.
2. Elegir nombres (`NOMBRES.md`).
3. Contrastar las fichas marcadas en `FUENTES.md` y sustituir fuentes no institucionales.

## Decisiones técnicas
- Phaser dibuja escenarios, mapa, viajes y capturas. Los textos y botones son HTML: mejor lectura, teclado y accesibilidad.
- Arte y audio por código: sin archivos que cargar ni licencias que gestionar.
- El plazo se calcula con una simulación de cada ruta y un margen único (`datos/reglas.js`).
- De noche (23:00 a 7:00) se descansa y el plazo corre.
- Tres personas inocentes entre las fichas evitan resolver por descarte.
- En Natural Earth, Napo y Tungurahua vienen intercambiadas; `herramientas/mapa.py` lo corrige.
