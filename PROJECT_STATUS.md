# Estado del proyecto

**Objetivo:** videojuego educativo de investigación en siete casos por el Ecuador.
**Versión:** v0.3.0. Campaña completa y jugable. **No publicada en GitHub Pages.**
**Último commit funcional y tag estable:** `v0.3.0` (rama `master`).

## Terminado
Etapas 1 a 8 y la caché de la etapa 9: siete casos, villana, seis delincuentes, base de datos con 18 fichas, 24 provincias, 30 localidades, 60 fichas ampliadas, mapa, terminal, puntuación, tutorial, preguntas, siete melodías suaves, accesibilidad y diseño adaptable.

## Probado (Chromium)
- 16 pruebas del motor, incluidas 700 partidas aleatorias.
- Campaña completa con clics reales, orden denegada sin evidencias, ayuda, plazo agotado y reintento.
- Teclado, audio activo, seis tamaños de pantalla y texto grande.
- Sin conexión, reconexión, apertura posterior sin conexión y cambio de versión de la caché.
- Nada guardado en localStorage, sessionStorage, cookies ni IndexedDB.

## Probado (WebKit, familia de motor de Safari)
- WebKitGTK 2.52 en Linux: campaña completa con clics reales y audio activo.
- Tamaños de iPhone SE, estándar, Max y horizontal; iPad vertical, horizontal, mini y pantalla dividida.

## Sin probar
- Safari en un iPhone o iPad físico: sonido con el interruptor de silencio, zonas seguras, toque y uso sin conexión.
- Firefox y Edge. Nadie ha escuchado aún la música.
- Duración real de los casos (15 a 25 minutos es una estimación).

## Pendiente
1. Repositorio personal: la sesión no puede crearlo. Subir `master`, `develop` y tags; activar Pages; comprobar la URL.
2. Contrastar las fichas marcadas en `FUENTES.md` y sustituir fuentes no institucionales.

## Decisiones técnicas
- Cada localidad tiene dos testigos propios, coherentes con el lugar que atienden, y una ilustración propia de 480x270 (`js/paisajes.js`, pintada con `js/pincel.js`).
- Yachay y Urcuquí son localidades distintas; ambas en Imbabura, cantón Urcuquí.
- Orden de aprehensión: el jugador escribe las características en la base de datos; una sola coincidencia permite pedirla.
- La música se mide: volumen inicial unos 12 dB por debajo de la v0.2.0.
- Safari: audio activado al soltar el dedo y modo «playback», controles sin estilo de iOS, zonas seguras y barra de comandos fija en teléfonos.
- Phaser dibuja escenarios, mapa, viajes y capturas. Los textos y botones son HTML: mejor lectura, teclado y accesibilidad.
- Arte y audio por código: sin archivos que cargar ni licencias que gestionar.
- El plazo se calcula con una simulación de cada ruta y un margen único (`datos/reglas.js`).
- De noche (23:00 a 7:00) se descansa y el plazo corre.
- Once fichas ajenas a la campaña evitan resolver por descarte.
- En Natural Earth, Napo y Tungurahua vienen intercambiadas; `herramientas/mapa.py` lo corrige.
