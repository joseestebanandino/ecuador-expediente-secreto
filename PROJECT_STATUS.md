# Estado del proyecto

**Objetivo:** videojuego educativo de investigación en siete casos por el Ecuador.
**Versión:** v0.6.0. Campaña completa y jugable. Publicada en https://joseestebanandino.github.io/ecuador-expediente-secreto/ (rama `master`).
**Último commit funcional y tag estable:** `v0.6.0` (rama `master`).

## Terminado
Etapas 1 a 8 y la caché de la etapa 9: siete casos, villana, seis delincuentes, base de datos con 18 fichas, 24 provincias, 30 localidades, 90 fichas ampliadas, mapa, terminal, puntuación, tutorial, preguntas, siete melodías suaves, accesibilidad y diseño adaptable.

## Probado (Chromium)
- 22 pruebas del motor, incluidas 700 partidas aleatorias.
- Campaña completa con clics reales, preguntando a los tres testigos; fuga sin orden y captura posterior en otra ciudad (caso 2, en el puesto que le toque).
- Viaje, escondite y arresto con la animación completa, sin saltarlos.
- Orden denegada sin evidencias, ayuda, plazo agotado y reintento.
- Teclado, audio activo, seis tamaños de pantalla y texto grande.
- Sin conexión, reconexión, apertura posterior sin conexión y cambio de versión de la caché.
- Averías provocadas (`tests/averias.py`): memoria de imágenes limitada a 60 y 36 MB, un cuadro con error, regreso de segundo plano sin aviso y navegador que no da cuadros. Las imágenes vuelven solas y la partida no se atasca. La v0.5.0 se atascaba.
- El archivo único se compila para iOS 15 o posterior; simulado sin las funciones recientes, no en un iPhone antiguo real.
- Nada guardado en localStorage, sessionStorage, cookies ni IndexedDB.

## Probado (WebKit, familia de motor de Safari)
- WebKitGTK 2.52 en Linux: campaña completa con clics reales y audio activo.
- Tamaños de iPhone SE, estándar, Max y horizontal; iPad vertical, horizontal, mini y pantalla dividida.

## Sin probar
- Safari en un iPhone o iPad físico: sonido con el interruptor de silencio, zonas seguras, toque y uso sin conexión.
- Firefox y Edge. Nadie ha escuchado aún la música.
- Duración real de los casos (15 a 25 minutos es una estimación).

## Pendiente
1. Con fuga sin orden e interrogando a todos en cada parada, el plazo solo alcanza siempre en el caso 2: valorar una prórroga.
2. Contrastar las fichas marcadas en `FUENTES.md` y sustituir fuentes no institucionales.

## Decisiones técnicas
- Los hitos de cada ciudad (`js/hitos.js`) son dibujos propios a partir de sus rasgos reales, observados en fotografías públicas de referencia (Bing Imágenes, 30-12-2026). No se copió ni se incluye ninguna foto.
- Cada testigo tiene escena propia (`js/encuentros.js`): 90 fondos con su primer plano, vestuario, pose y vida. Se muestra al pulsar su nombre en Investigar; la persona respira, parpadea y mueve la boca mientras sale el texto.
- Los casos 1 a 6 se barajan en cada partida (`sortearOrden`) y Obsidiana es siempre el último. El hilo de la trama vive en `HILO` (`datos/casos.js`) y depende del puesto, no del caso.
- Cada localidad tiene tres testigos propios, coherentes con el lugar que atienden, y una ilustración propia de 960x540 (`js/paisajes.js`, pintada con `js/pincel.js`).
- Las rutas saltan siempre de una región a otra. El transporte sale de la distancia en el mapa, y cada parada ofrece seis destinos.
- Quién sabe el rumbo y quién vio a la persona se sortea en cada partida (semilla en `iniciarCaso`). Al menos un testigo sabe cada cosa.
- Ningún texto previo a la captura revela a la persona buscada; una prueba lo comprueba. En los rastros y el escondite va encapuchada.
- Sin orden, la persona huye a otra región: se pierden horas y puntos, y los testigos del lugar vieron hacia dónde fue.
- Pistas de rumbo por destino en `datos/pistas.js`: cuatro por localidad.
- Rastros: al acertar una parada, 60 % de probabilidad (`probRastro`) de una de seis escenas. En una ciudad equivocada no aparece nunca.
- Las personas que nada tapa no se pintan en la ilustración: `js/vida.js` las anima. Si cambia una ilustración, ejecute `herramientas/censo.py`.
- Cada viaje pinta la ciudad de destino antes de arrancar, para que la llegada no se trabe.
- Phaser deja de dibujar para siempre si un cuadro lanza un error. `js/escenas.js` lo captura, oculta la pieza rota y un vigilante reanuda el dibujo.
- Solo se conservan en memoria las últimas localidades pintadas.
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
