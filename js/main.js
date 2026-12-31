// Interfaz y flujo del juego. El estado vive solo en memoria: no se guarda nada en el navegador.
import * as M from './motor.js';
import * as Arte from './arte.js';
import * as Esc from './escenas.js';
import { audio } from './audio.js';
import { REGLAS as R, NOMBRES } from '../datos/reglas.js';
import { LOCALIDADES, PROVINCIAS, REGIONES } from '../datos/geografia.js';
import { COLABORADORES, LOCALES, SOSPECHOSOS, CATEGORIAS, RASGOS } from '../datos/personajes.js';
import { FICHAS, FUENTES, PREGUNTAS } from '../datos/cultura.js';

// ---------- Utilidades ----------
const $ = (s, r = document) => r.querySelector(s);
function h(tag, props = {}, ...hijos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) { if (v == null || v === false) continue; if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style') e.style.cssText = v; else if (k in e && k !== 'list' && k !== 'role') e[k] = v; else e.setAttribute(k, v === true ? '' : v); }
  e.append(...hijos.flat().filter((x) => x != null && x !== false)); return e;
}
const boton = (t, fn, cls = '', extra = {}) => h('button', { type: 'button', class: 'btn ' + cls, onclick: (ev) => { audio.desbloquear(); audio.fx('clic'); fn(ev); }, ...extra }, t);
const urls = {};
const cara = (a, expr = 'neutral', clase = 'cara') => { const k = JSON.stringify(a) + expr; urls[k] ??= Arte.retrato(a, expr).toDataURL(); return h('img', { src: urls[k], alt: '', class: clase, width: 48, height: 48 }); };
const caraOculta = () => { urls.sil ??= Arte.silueta().toDataURL(); return h('img', { src: urls.sil, alt: '', class: 'cara', width: 48, height: 48 }); };
const miniatura = (loc) => { if (!urls['m' + loc]) { const c = document.createElement('canvas'); c.width = 640; c.height = 360; c.getContext('2d').drawImage(Arte.lamina(loc), 0, 0, 640, 360); urls['m' + loc] = c.toDataURL('image/jpeg', 0.86); c.width = c.height = 0; } return urls['m' + loc]; };
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const dia = (d) => `${DIAS[d.getUTCDay()]} ${d.getUTCDate()} de ${MESES[d.getUTCMonth()]}`;
const reloj = (d) => String(d.getUTCHours()).padStart(2, '0') + ':00';
const horas = (n) => (n === 0 ? 'sin coste' : n + ' h');
const nomLoc = (l) => LOCALIDADES[l].n;

// ---------- Estado (solo memoria) ----------
const ajustes = { contraste: false, destellos: false, animaciones: matchMedia('(prefers-reduced-motion: reduce)').matches, texto: 1, musica: 0.3, efectos: 0.5, mudo: false, velocidad: 2 };
let sesion = null, p = null, tutorial = 0, repeticion = false;
const T = (s) => s.replaceAll('{agente}', 'agente ' + (sesion?.perfil.nombre || 'Sin Nombre')).replaceAll('{red}', NOMBRES.red).replace(/^agente/, 'Agente').replace(/([.?!¿¡]\s|\n)agente /g, (m) => m.replace('agente', 'Agente'));
const app = $('#app'), capa = $('#capa');

// ---------- Texto progresivo ----------
let escritura = null;
function escribir(el, texto, fin) {
  escritura?.(); const v = [0, 45, 90, 180][ajustes.velocidad === 0 ? 0 : ajustes.velocidad];
  el.setAttribute('aria-label', texto);
  if (!v || ajustes.animaciones) { el.textContent = texto; fin?.(); return; }
  const a = h('span', { 'aria-hidden': 'true' }), b = h('span', { class: 'porvenir', 'aria-hidden': 'true' }, texto); el.replaceChildren(a, b);
  let i = 0, t0 = performance.now(), id;
  const acabar = () => { cancelAnimationFrame(id); escritura = null; el.textContent = texto; fin?.(); };
  const paso = (t) => { const n = Math.min(texto.length, Math.floor(((t - t0) / 1000) * v)); if (n !== i) { i = n; a.textContent = texto.slice(0, i); b.textContent = texto.slice(i); } if (i >= texto.length) acabar(); else id = requestAnimationFrame(paso); };
  escritura = acabar; id = requestAnimationFrame(paso);
}

// ---------- Ventanas ----------
const pila = [];
function ventana(titulo, contenido, { cerrar = true, alCerrar, clase = '' } = {}) {
  const id = 'v' + Date.now() + pila.length, previo = document.activeElement;
  const v = h('section', { class: 'ventana ' + clase, role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': id },
    h('header', {}, h('h2', { id }, titulo), cerrar && h('button', { type: 'button', class: 'cerrar', 'aria-label': 'Cerrar ventana', onclick: () => cerrarVentana() }, '×')),
    h('div', { class: 'cuerpo' }, contenido));
  const fondo = h('div', { class: 'fondo' }, v); pila.push({ fondo, cerrar, alCerrar, previo }); capa.append(fondo); app.inert = true; pila.slice(0, -1).forEach((x) => (x.fondo.inert = true)); audio.fx('abrir');
  enfocar(v); return v;
}
const enfocar = (v) => { const f = $('.cuerpo button:not([disabled]), .cuerpo input, .cerrar', v); f?.focus({ preventScroll: true }); };
function cerrarVentana(forzar) {
  const x = pila.at(-1); if (!x || (!x.cerrar && !forzar)) return; pila.pop(); escritura = null; x.fondo.remove(); audio.fx('cerrar');
  if (pila.length) pila.at(-1).fondo.inert = false; else app.inert = false;
  if (x.previo?.isConnected) x.previo.focus({ preventScroll: true }); x.alCerrar?.();
}
function cerrarTodo() { while (pila.length) { const x = pila.pop(); x.fondo.remove(); } app.inert = false; escritura = null; }
const cambiarCuerpo = (v, ...c) => { $('.cuerpo', v).replaceChildren(...c.flat()); $('.cuerpo', v).scrollTop = 0; enfocar(v); };
let avisoT;
function aviso(t, tipo = '') { const a = $('#aviso'); a.textContent = t; a.className = 'visible ' + tipo; clearTimeout(avisoT); avisoT = setTimeout(() => (a.className = ''), 4200); }

// ---------- Diálogo por líneas ----------
function dialogo(titulo, lineas, fin, { omitir = false, musica } = {}) {
  let i = 0; if (musica) audio.musica(musica);
  const v = ventana(titulo, '', { cerrar: false, clase: 'charla' });
  const paso = () => {
    const [q, e, x] = lineas[i], per = COLABORADORES[q], ult = i === lineas.length - 1, txt = h('p', { class: 'dice' });
    const oculto = q === 'villana' && !(p?.caso.id === 7 && p.estado === 'capturado');
    const sig = boton(ult ? 'Entendido' : 'Seguir', () => { if (escritura) return escritura(); if (ult) { cerrarVentana(true); fin?.(); } else { i++; paso(); } }, 'pri');
    cambiarCuerpo(v, h('div', { class: 'quien' }, oculto ? caraOculta() : cara(per.a, e, 'cara grande'), h('div', {}, h('strong', {}, q === 'villana' && !oculto ? SOSPECHOSOS.obsidiana.n : per.n), h('small', {}, q === 'villana' && !oculto ? 'Obsidiana' : per.rol))), txt, h('div', { class: 'fila' }, sig, omitir && !ult && boton('Saltar', () => { cerrarVentana(true); fin?.(); }, 'sec'), h('span', { class: 'cuenta' }, `${i + 1} / ${lineas.length}`)));
    escribir(txt, T(x));
  }; paso();
}

// ---------- Portada ----------
function portada() {
  cerrarTodo(); p = null; document.body.dataset.pantalla = 'portada';
  const lz = h('div', { class: 'marco' });
  app.replaceChildren(h('main', { class: 'portada' }, lz,
    h('div', { class: 'titulo' }, h('h1', {}, h('span', {}, 'Ecuador'), 'Expediente Secreto'), h('p', {}, 'Siete casos, 24 provincias y una villana que siempre va un paso adelante.')),
    h('nav', { class: 'menu', 'aria-label': 'Menú principal' }, sesion && boton('Volver a los casos', tablero, 'pri'), boton(sesion ? 'Nueva partida' : 'Comenzar', nuevaPartida, sesion ? '' : 'pri'), boton('Archivo cultural', () => archivo()), boton('Opciones', opciones), boton('Instrucciones', instrucciones), boton('Créditos', creditos)),
    ajustes.animaciones && matchMedia('(prefers-reduced-motion: reduce)').matches && h('div', { class: 'alerta quietas' }, h('p', {}, 'Su dispositivo pide reducir el movimiento, así que las animaciones están apagadas.'), boton('Encender animaciones', () => { ajustes.animaciones = false; aplicar(); portada(); aviso('Animaciones encendidas', 'bien'); }, 'pri')),
    h('p', { class: 'nota' }, `Versión ${NOMBRES.version}. `, 'Modo clásico. Edad recomendada: desde 14 años. Todos los crímenes y personajes son ficticios.')));
  Esc.colocar(lz); Esc.mostrar('portada', {}, 'Quito de noche bajo dos volcanes. Una mujer con sombrero sostiene un cristal que brilla.'); audio.musica('menu');
}
function nuevaPartida() {
  const f = h('form', { class: 'formulario', onsubmit: (e) => { e.preventDefault(); audio.desbloquear(); const d = new FormData(f); sesion = M.nuevaSesion({ nombre: (d.get('nombre') || '').trim().slice(0, 18) || 'Andrade', genero: d.get('genero'), origen: (d.get('origen') || '').trim().slice(0, 30) || 'Ecuador' }); tutorial = 0; cerrarTodo(); tablero(); } },
    h('p', { class: 'alerta' }, 'El progreso no se guarda. Si cierra o recarga esta página, la campaña empieza de nuevo.'),
    sesion && h('p', {}, 'Al comenzar perderá la campaña actual.'),
    h('label', {}, 'Nombre', h('input', { name: 'nombre', maxLength: 18, autocomplete: 'off', placeholder: 'Andrade' })),
    h('fieldset', {}, h('legend', {}, 'Agente'), ...[['mujer', 'Mujer'], ['hombre', 'Hombre']].map(([v, t], i) => h('label', { class: 'opcion' }, h('input', { type: 'radio', name: 'genero', value: v, checked: !i }), cara(Arte.aspectoJugador(v)), t))),
    h('label', {}, 'Procedencia (ciudad o país)', h('input', { name: 'origen', maxLength: 30, autocomplete: 'off', placeholder: 'Loja, Guayaquil, Perú…' })),
    h('button', { type: 'submit', class: 'btn pri' }, 'Aceptar la misión'));
  ventana(`Ficha de agente, ${NOMBRES.agencia}`, f);
}

// ---------- Tablero de casos ----------
function tablero() {
  cerrarTodo(); p = null; document.body.dataset.pantalla = 'tablero'; audio.musica('menu');
  app.replaceChildren(h('main', { class: 'tablero' },
    h('header', {}, cara(Arte.aspectoJugador(sesion.perfil.genero), 'neutral', 'cara grande'), h('div', {}, h('h1', {}, 'Agente ' + sesion.perfil.nombre), h('p', {}, `${M.rango(sesion)}, de ${sesion.perfil.origen}`), h('p', { class: 'total' }, `${M.totalSesion(sesion)} puntos`)), boton('Menú', portada, 'sec')),
    h('ol', { class: 'casos' }, sesion.orden.map((id, k) => {
      const c = M.caso(id), n = k + 1, ab = n <= sesion.desbloqueados, mejor = sesion.mejores[c.id];
      return h('li', { class: ab ? (mejor ? 'hecho' : 'abierto') : 'cerrado' }, h('button', { type: 'button', disabled: !ab, 'data-caso': c.id, onclick: () => { audio.desbloquear(); audio.fx('clic'); empezar(c.id); } },
        h('span', { class: 'num' }, n), h('span', { class: 'txt' }, h('strong', {}, ab ? c.titulo : 'Expediente sellado'), h('span', {}, ab ? c.resumen : `Se abre al resolver el caso ${k}.`)),
        h('span', { class: 'est' }, mejor ? `Mejor: ${mejor}` : ab ? 'Investigar' : 'Cerrado')));
    })),
    sesion.completada && h('p', { class: 'alerta bien' }, 'Campaña completada. Puede repetir cualquier caso para mejorar su marca de esta sesión.'),
    h('div', { class: 'fila' }, boton('Archivo cultural', () => archivo()), boton('Instrucciones', instrucciones, 'sec'), boton('Opciones', opciones, 'sec'))));
}
function empezar(id) {
  const n = sesion.orden.indexOf(id) + 1; repeticion = sesion.jugados.has(id); p = M.iniciarCaso(id, undefined, n); const c = p.caso; tutorial = n === 1 && !repeticion ? 1 : 0;
  panel();
  const plazo = ['coord', 'serio', `Objeto robado: ${c.pieza.toLowerCase()}. Tiene hasta el ${dia(M.fecha(p, p.limite))} a las ${reloj(M.fecha(p, p.limite))}. Pasada esa hora, el rastro se enfría.`];
  dialogo(`Caso ${n}: ${c.titulo}`, repeticion ? [plazo] : [...c.intro, plazo], () => { musicaLugar(); pistaTutorial(); }, { omitir: !repeticion, musica: 'villana' });
}

// ---------- Panel principal ----------
const COMANDOS = [['Ver', ver, 'ojo'], ['Viajar', viajar, 'viaje'], ['Investigar', investigar, 'lupa'], ['Terminal', () => terminal(), 'term']];
const musicaLugar = () => { audio.atenuar(false); audio.musica(M.puedeCercar(p) || (M.esFinal(p) && p.orden) || M.restante(p) <= 12 ? 'persecucion' : PROVINCIAS[LOCALIDADES[p.loc].p].r); };
function panel() {
  document.body.dataset.pantalla = 'juego';
  const l = LOCALIDADES[p.loc], pr = PROVINCIAS[l.p], d = M.fecha(p), rest = M.restante(p), pct = (rest / p.limite) * 100, lz = h('div', { class: 'marco' });
  app.replaceChildren(h('main', { class: 'juego' },
    h('header', { class: 'barra' }, h('div', { class: 'reloj' }, h('strong', {}, reloj(d)), h('span', {}, dia(d))),
      h('div', { class: 'plazo' }, h('span', {}, `Quedan ${rest} h`), h('div', { class: 'medidor' + (pct < 25 ? ' bajo' : ''), role: 'img', 'aria-label': `Queda el ${Math.round(pct)} % del plazo` }, h('i', { style: `width:${pct}%` }))),
      h('div', { class: 'util' }, h('button', { type: 'button', 'aria-label': 'Instrucciones', onclick: instrucciones }, '?'), h('button', { type: 'button', 'aria-label': 'Opciones', onclick: opciones }, '≡'))),
    h('div', { class: 'escena' }, lz, h('div', { class: 'rotulo' }, h('h1', {}, l.n), h('span', { class: 'reg ' + pr.r }, `${pr.n}, ${REGIONES[pr.r].n}`))),
    h('div', { class: 'info' }, h('p', { class: 'desc' }, l.d), h('div', { id: 'guia', role: 'status' }), M.puedeCercar(p) && boton(['Tender el cerco ', h('small', {}, horas(R.horas.cerco))], capturar, 'pri cerco'),
      p.orden && !M.puedeCercar(p) && h('p', { class: 'sello' }, `Orden emitida contra ${SOSPECHOSOS[p.orden].alias}`)),
    h('nav', { class: 'comandos', 'aria-label': 'Acciones' }, COMANDOS.map(([t, f, k], i) => h('button', { type: 'button', class: 'cmd', id: 'cmd' + (i + 1), onclick: () => { audio.desbloquear(); f(); } }, h('i', { class: 'ico ' + k, 'aria-hidden': 'true' }), h('span', {}, t), h('kbd', {}, i + 1))))));
  escenaLugar(lz); musicaLugar(); pistaTutorial();
}
const escenaLugar = (lz = $('.escena .marco')) => { Esc.colocar(lz); Esc.mostrar('lugar', { loc: p.loc, hora: M.fecha(p).getUTCHours() }, `${nomLoc(p.loc)}. ${LOCALIDADES[p.loc].d}`); };

// ---------- Tutorial del primer caso ----------
function pistaTutorial() {
  const g = $('#guia'); if (!g) return; document.querySelectorAll('.cmd.brilla').forEach((x) => x.classList.remove('brilla')); g.replaceChildren();
  if (!tutorial || !p || p.caso.puesto !== 1) return;
  const rasgos = Object.keys(p.rasgos).length, destino = p.pistas.some((x) => x.tipo === 'destino' && x.loc === p.loc);
  const [t, n] = p.orden ? (M.esFinal(p) ? ['Llegó al final del rastro. Pulse «Tender el cerco».', 0] : ['Orden lista. Siga las pistas hasta el último destino.', 2])
    : rasgos >= R.rasgosMinimos ? ['Ya tiene tres descripciones de la persona. Abra la terminal, escriba las características en la base de datos y busque coincidencias.', 4]
      : M.parada(p) < 0 ? ['Aquí nadie ha visto nada. Vuelva por donde vino y relea sus pistas.', 2]
        : destino ? ['Tiene una pista del siguiente destino. Reúna también señas de la persona y luego viaje.', 2]
          : ['Empiece por investigar: hable con la gente del lugar. No todos saben lo mismo. Cada acción muestra cuántas horas cuesta.', 3];
  g.append(h('p', {}, t), h('button', { type: 'button', class: 'enlace', onclick: () => { tutorial = 0; pistaTutorial(); } }, 'Quitar la ayuda'));
  if (n) $('#cmd' + n)?.classList.add('brilla');
}

// ---------- Consecuencias de una acción ----------
function trasAccion(r, seguir, nota = '') {
  if (r.agotado) { cerrarTodo(); return fracaso(); }
  if (r.descanso) aviso(`${nota}Se hizo de noche. Descansa ${r.descanso} h, hasta las ${reloj(M.fecha(p))}.`);
  seguir?.();
}

// ---------- Ver ----------
function ver() {
  const l = LOCALIDADES[p.loc], pr = PROVINCIAS[l.p];
  ventana(l.n, [h('p', {}, l.d), h('h3', {}, pr.n), h('p', {}, pr.t), h('h3', {}, 'Lugares de interés'), h('ul', { class: 'simple' }, l.l.map(([n, d]) => h('li', {}, h('strong', {}, n + '. '), d))),
    h('h3', {}, 'Libreta'), listaPistas(p.pistas.filter((x) => x.loc === p.loc), 'Todavía no ha reunido pistas aquí.'),
    h('div', { class: 'fila' }, boton('Abrir en el archivo cultural', () => archivo(l.p), 'sec'), boton('Abandonar el caso', abandonar, 'sec'))]);
}
function abandonar() { ventana('¿Abandonar el caso?', [h('p', {}, 'Volverá al tablero y perderá lo reunido en este intento. Los casos resueltos se conservan.'), h('div', { class: 'fila' }, boton('Seguir investigando', () => cerrarVentana(), 'pri'), boton('Abandonar', tablero, 'sec'))]); }
const listaPistas = (l, vacio) => (l.length ? h('ul', { class: 'pistas' }, l.map((x) => h('li', { class: 'de-' + x.tipo }, h('small', {}, `${nomLoc(x.loc).split(' (')[0]}, ${x.quien}`), x.texto))) : h('p', { class: 'vacio' }, vacio));

// ---------- Viajar ----------
function viajar() {
  const ds = M.destinos(p); let sel = null;
  const lz = h('div', { class: 'marco mapa' }), ok = boton('Elija un destino', () => sel && partir(sel), 'pri', { disabled: true });
  const pinta = () => Esc.mostrar('mapa', { loc: p.loc, destinos: ds, sel: sel?.id, visitados: p.viajes }, 'Mapa del Ecuador con las 24 provincias. Los destinos numerados son los de la lista.');
  const elegir = (d) => { sel = d; bs.forEach((b, i) => b.setAttribute('aria-pressed', ds[i] === d)); ok.disabled = false; ok.replaceChildren(`Viajar a ${nomLoc(d.id).split(' (')[0]} `, h('small', {}, horas(d.horas))); pinta(); };
  const bs = ds.map((d, i) => h('button', { type: 'button', class: 'destino', 'aria-pressed': 'false', onclick: () => { audio.fx('clic'); elegir(d); } }, h('b', {}, i + 1), h('span', {}, nomLoc(d.id), h('small', {}, PROVINCIAS[LOCALIDADES[d.id].p].n)), h('em', {}, `${R.nombreViaje[d.tipo]}, ${d.horas} h`)));
  const ult = p.pistas.filter((x) => x.tipo === 'destino' && x.loc === p.loc);
  const v = ventana('¿Adónde viaja?', [h('div', { class: 'cols' }, h('div', {}, lz, h('p', { class: 'leyenda' }, Object.entries(REGIONES).map(([k, r]) => h('span', {}, h('i', { class: k }), r.n)))), h('div', {}, listaPistas(ult, 'Sin pistas de rumbo en esta localidad. Puede viajar a ciegas, pero el reloj corre.'), h('div', { class: 'destinos', role: 'group', 'aria-label': 'Destinos posibles' }, bs))), h('div', { class: 'pie' }, ok)], { clase: 'ancha', alCerrar: () => { if (p && $('.escena .marco')) escenaLugar(); } });
  Esc.colocar(lz); pinta();
  lz.addEventListener('click', (e) => { const c = Esc.lienzoJuego().getBoundingClientRect(), x = ((e.clientX - c.left) / c.width) * 480, y = ((e.clientY - c.top) / c.height) * 270; const m = ds.map((d) => [Math.min(Math.hypot(d._xy[0] - x, d._xy[1] - y), Math.hypot(Arte.PUNTOS[d.id][0] - x, Arte.PUNTOS[d.id][1] - y)), d]).sort((a, b) => a[0] - b[0])[0]; if (m && m[0] < 24) { audio.fx('clic'); elegir(m[1]); } });
  function partir(d) {
    const hora = M.fecha(p).getUTCHours(), r = M.viajar(p, d.id); cerrarTodo(); audio.jingle('viaje');
    cine(`Rumbo a ${nomLoc(d.id).split(' (')[0]}`, 'viaje', { origen: r.origen, dest: d.id, tipo: d.tipo, hora, horas: d.horas, genero: sesion.perfil.genero }, `Viaje en ${R.nombreViaje[d.tipo]}, ${d.horas} horas.`, () => trasAccion(r, () => { panel(); if (M.hayEscondite(p)) return escondite(); const t = M.rastro(p); if (t) verRastro(t); else mensajeVillana(); }));
  }
}
// ---------- Secuencias animadas: siempre se pueden saltar ----------
function cine(titulo, escena, datos, texto, fin, visible = texto) {
  $('#aviso').className = '';
  const lz = h('div', { class: 'marco' });
  ventana(titulo, [lz, h('div', { class: 'fila' }, h('p', { class: 'vacio', 'aria-label': texto }, visible), boton('Saltar', () => Esc.saltar(), 'sec'))], { cerrar: false, clase: 'cine' });
  let ya = false; const acabar = () => { if (ya) return; ya = true; clearTimeout(tope); cerrarTodo(); fin(); }, tope = setTimeout(acabar, 20000);
  $('.fila .btn', lz.parentElement).addEventListener('click', () => setTimeout(acabar, 400));
  Esc.colocar(lz); Esc.mostrar(escena, { ...datos, alTerminar: acabar }, texto);
}
const RASTRO = { sombra: 'Alguien corre por los tejados y desaparece.', moto: 'Una persona encapuchada escapa en moto.', tarjeta: 'Alguien deja caer una tarjeta de vidrio negro al huir.', huellas: 'Hay huellas recientes que llevan hasta la esquina.', vecino: 'Una persona del lugar señala por dónde huyó alguien con capucha.', bus: 'Alguien con capucha baja de un bus y sale corriendo.' };
function verRastro(t) { audio.jingle('descubrimiento'); cine('Pasó por aquí', 'rastro', { loc: p.loc, hora: M.fecha(p).getUTCHours(), tipo: t }, RASTRO[t], () => { panel(); aviso('Va por buen camino: la persona buscada estuvo aquí.', 'bien'); mensajeVillana(); }); }
function escondite() {
  M.verEscondite(p); audio.musica('persecucion');
  cine('Alguien se esconde', 'escondite', { loc: p.loc, hora: M.fecha(p).getUTCHours(), genero: sesion.perfil.genero }, 'Una persona encapuchada se oculta entre cajas y puestos. Usted la busca con la linterna, pero trepa y se pierde entre los tejados.', () => { panel(); aviso(p.orden ? 'Sigue en esta ciudad. Tienda el cerco.' : 'Sigue en esta ciudad, pero usted no tiene la orden de aprehensión.', p.orden ? 'bien' : ''); $('.cerco')?.focus({ preventScroll: true }); }, 'Busque con cuidado. No puede estar lejos.');
}
function mensajeVillana() {
  if (p.mensajeVisto || M.parada(p) < Math.floor(p.caso.ruta.length / 2)) return; p.mensajeVisto = true;
  dialogo('Transmisión interceptada', [['villana', p.caso.mensaje[0], p.caso.mensaje[1]]], () => { musicaLugar(); $('#cmd3')?.focus(); }, { musica: 'villana' });
}

// ---------- Investigar ----------
function investigar() {
  const v = ventana('Investigar en ' + nomLoc(p.loc).split(' (')[0], ''); const lista = () => { v.classList.remove('conversa'); cambiarCuerpo(v, h('div', { class: 'lugares' }, LOCALIDADES[p.loc].l.map(([n, d], i) => {
    const c = M.costeVisita(p, i), t = M.testigos(p.loc)[i];
    return h('button', { type: 'button', class: 'lugar', onclick: () => { audio.fx('clic'); entrar(i); } }, cara(t.a), h('span', {}, h('strong', {}, t.n), h('small', {}, `${t.rol[0].toUpperCase() + t.rol.slice(1)}. ${n}`), h('span', {}, d)), h('em', {}, c ? horas(c) : 'Visitado'));
  })), h('p', { class: 'vacio' }, 'No todos saben algo. Volver a un lugar o repetir una pregunta no gasta tiempo.')); };
  const entrar = (i) => {
    const r = M.visitar(p, i); if (r.agotado) return trasAccion(r);
    const volver = boton('Otros lugares', () => { audio.atenuar(false); escenaLugar(); lista(); }, 'sec');
    audio.atenuar(true); trasAccion(r, refrescar); charla(i, volver);
  };
  const charla = (i, volver) => {
    v.classList.add('conversa'); const t = M.testigos(p.loc)[i], dice = h('p', { class: 'dice' }), lz = h('div', { class: 'marco' }), extra = h('div');
    const preg = [['destino', '¿Hacia dónde se fue?'], ['persona', '¿Cómo era esa persona?'], ['cultura', 'Cuénteme algo de este lugar']];
    const decir = (tx) => { Esc.hablar(60000); escribir(dice, tx, () => Esc.hablar(0)); };
    const bs = h('div', { class: 'preguntas' });
    const pintar = () => bs.replaceChildren(...preg.map(([q, tx]) => { const hecha = p.preguntas.has(p.loc + i + q), c = M.costePregunta(p, i, q); return boton([tx, h('small', {}, hecha ? 'ya preguntado' : horas(c))], () => pregunta(q), hecha ? 'sec' : ''); }), volver);
    const pregunta = (q) => {
      const r = M.preguntar(p, i, q); extra.replaceChildren();
      if (r.agotado) return trasAccion(r);
      if (q === 'cultura') { const f = FICHAS[p.loc][i], nueva = !sesion.fichas.has(p.loc + i); sesion.fichas.add(p.loc + i); decir(f[2]); extra.append(h('p', { class: 'dato' }, h('strong', {}, `${f[0]}: ${f[1]}. `), f[3] ? 'Dato documentado, guardado en el archivo cultural.' : 'Dato guardado en el archivo cultural. Fuente por contrastar.')); if (nueva) aviso('Ficha cultural desbloqueada', 'bien'); }
      else { decir(r.texto); if (r.nueva) { audio.jingle('descubrimiento'); aviso(q === 'persona' ? 'Nueva seña del sospechoso' : 'Nueva pista de rumbo', 'bien'); } }
      trasAccion(r, refrescar, r.nueva ? (q === 'persona' ? 'Nueva seña del sospechoso. ' : 'Nueva pista de rumbo. ') : ''); pintar(); $('button', bs)?.focus({ preventScroll: true });
    };
    cambiarCuerpo(v, h('div', { class: 'testigo' }, h('div', { class: 'encuentro' }, lz, h('div', { class: 'quien' }, h('div', {}, h('strong', {}, t.n), h('small', {}, `${t.rol}. ${LOCALIDADES[p.loc].l[i][0]}`)))), h('div', { class: 'lado' }, dice, extra, bs)));
    Esc.colocar(lz); Esc.mostrar('encuentro', { loc: p.loc, i, hora: M.fecha(p).getUTCHours() }, `${t.n}, ${t.rol}, en ${LOCALIDADES[p.loc].l[i][0]}.`); pintar(); enfocar(v); escribir(dice, t.h, () => Esc.hablar(0)); if (!ajustes.animaciones) setTimeout(() => { if (escritura) Esc.hablar(60000); }, 350);
  };
  pila.at(-1).alCerrar = () => { if (p?.estado === 'activo') panel(); }; lista();
}
// Actualiza solo el reloj del panel mientras hay una ventana abierta
function refrescar() { if (!p) return; const d = M.fecha(p), rest = M.restante(p), pct = (rest / p.limite) * 100; const s = $('.reloj strong'); if (!s) return; s.textContent = reloj(d); $('.reloj span').textContent = dia(d); $('.plazo span').textContent = `Quedan ${rest} h`; $('.medidor i').style.width = pct + '%'; $('.medidor').classList.toggle('bajo', pct < 25); }

// ---------- Terminal ----------
function terminal(pest = 'expediente') {
  const v = ventana(`Terminal de ${NOMBRES.agencia}`, '', { clase: 'ancha terminal', alCerrar: () => { if (p?.estado === 'activo') panel(); } });
  const abas = [['expediente', 'Expediente'], ['base', 'Base de datos'], ['fichas', 'Fichas'], ['ayuda', 'Ayuda']];
  const testimonios = () => p.pistas.filter((x) => x.tipo === 'persona');
  const ficha = (s, criterio = {}) => h('article', { class: 'ficha' }, h('div', { class: 'quien' }, cara(s.a, 'serio'), h('div', {}, h('strong', {}, s.alias), h('small', {}, `${s.n}. ${s.esp}`))), h('p', {}, s.bio), h('ul', {}, Object.entries(s.r).map(([c, x]) => h('li', { class: criterio[c] ? 'si' : '' }, h('small', {}, CATEGORIAS[c]), h('span', {}, RASGOS[c][x][0])))));
  const ir = (x) => {
    const cont = {
      expediente: () => [h('p', {}, h('strong', {}, `Caso ${p.caso.puesto}: ${p.caso.titulo}. `), p.caso.resumen), h('dl', { class: 'datos' }, h('dt', {}, 'Pieza robada'), h('dd', {}, p.caso.pieza), h('dt', {}, 'Plazo'), h('dd', {}, `${dia(M.fecha(p, p.limite))}, ${reloj(M.fecha(p, p.limite))}`), h('dt', {}, 'Orden'), h('dd', {}, p.orden ? `Emitida contra ${SOSPECHOSOS[p.orden].alias}` : 'Pendiente')), h('h3', {}, 'Sobre la persona'), listaPistas(testimonios(), 'Nadie la ha descrito todavía. Pregunte a los testigos cómo era.'), h('h3', {}, 'Sobre el rumbo'), listaPistas(p.pistas.filter((q) => q.tipo === 'destino'), 'Sin pistas de rumbo. Salga a investigar.'), h('div', { class: 'fila' }, boton('Buscar en la base de datos', () => ir('base'), 'pri'), boton('Archivo cultural', () => archivo(), 'sec'))],
      base: baseDatos,
      fichas: () => [h('p', {}, `${M.listaSospechosos(p).length} fichas con antecedentes o bajo observación. No todas las personas son culpables.`), h('div', { class: 'fichas' }, M.listaSospechosos(p).map((s) => ficha(s)))],
      ayuda: () => [h('div', { class: 'quien' }, cara(COLABORADORES.esp.a, 'pensativo', 'cara grande'), h('div', {}, h('strong', {}, COLABORADORES.esp.n), h('small', {}, COLABORADORES.esp.rol))), h('p', { class: 'dice', id: 'ayuda-t' }, 'Puedo rastrear llamadas y peajes para decirle el próximo destino sin rodeos. Eso toma tiempo, y a la jefa le baja la nota del informe.'), h('div', { class: 'fila' }, boton(['Pedir el rastreo ', h('small', {}, `${R.horas.ayudaDirecta} h, −${R.puntos.ayudaDirecta} puntos`)], (e) => { const b = e.currentTarget; const r = M.pedirAyuda(p); if (r.agotado) return trasAccion(r); b.disabled = true; escribir($('#ayuda-t'), r.texto); trasAccion(r, refrescar); }))],
    }[x]();
    cambiarCuerpo(v, h('div', { class: 'abas', role: 'tablist' }, abas.map(([k, t]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(k === x), onclick: () => { audio.fx('clic'); ir(k); } }, t))), ...cont); $(`[aria-selected=true]`, v)?.focus({ preventScroll: true });
  };
  // El jugador escribe las características; si una sola ficha coincide, puede pedir la orden.
  function baseDatos() {
    if (p.orden) return [h('p', { class: 'alerta bien' }, `Orden de aprehensión emitida contra ${SOSPECHOSOS[p.orden].n}, alias ${SOSPECHOSOS[p.orden].alias}.`), h('p', {}, M.esFinal(p) ? 'El objetivo está en esta ciudad. Cierre la terminal y tienda el cerco.' : 'Siga el rastro hasta el destino final para la captura.'), h('div', { class: 'fichas' }, ficha(SOSPECHOSOS[p.orden], p.criterio))];
    const cr = (p.criterio ??= {}), salida = h('div', { id: 'resultado', role: 'status' });
    const limpiar = () => salida.replaceChildren(h('p', { class: 'vacio' }, 'Complete lo que sepa y busque. Lo que no sepa, déjelo en «Sin dato».'));
    const campo = ([c, n]) => h('label', {}, n, h('select', { 'data-cat': c, onchange: (e) => { cr[c] = e.target.value; limpiar(); } }, h('option', { value: '' }, 'Sin dato'), Object.entries(RASGOS[c]).map(([k, x]) => h('option', { value: k, selected: cr[c] === k }, x[0]))));
    const consultar = () => {
      if (!Object.values(cr).some(Boolean)) { audio.fx('error'); return salida.replaceChildren(h('p', { class: 'alerta' }, 'Escriba al menos una característica.')); }
      const r = M.buscar(p, cr); if (r.agotado) return trasAccion(r); trasAccion(r, refrescar); audio.fx('abrir');
      const l = r.resultados, uno = l.length === 1;
      salida.replaceChildren(h('p', { class: 'alerta' + (uno ? ' bien' : '') }, !l.length ? 'Ninguna ficha reúne todas esas características. Relea los testimonios: puede haber un dato equivocado.' : uno ? 'Una sola coincidencia en la base de datos.' : `${l.length} coincidencias. Agregue más características para llegar a una sola.`),
        uno && h('div', { class: 'fila' }, boton(['Emitir orden de aprehensión ', h('small', {}, horas(R.horas.verificar))], () => emitir(l[0]), 'pri')), h('div', { class: 'fichas' }, l.map((s) => ficha(s, cr))));
      salida.scrollIntoView({ block: 'nearest' });
    };
    const emitir = (s) => {
      const r = M.identificar(p, s.id);
      if (r.insuficiente) { audio.fx('error'); return salida.prepend(h('p', { class: 'alerta' }, `El juez pide al menos ${R.rasgosMinimos} testimonios sobre la persona y usted tiene ${testimonios().length}. Siga preguntando.`)); }
      if (r.agotado) return trasAccion(r);
      if (r.ok) { audio.jingle('descubrimiento'); aviso('Orden de aprehensión emitida', 'bien'); refrescar(); return ir('base'); }
      audio.fx('error'); refrescar(); salida.replaceChildren(h('p', { class: 'alerta' }, `Orden denegada: ${s.alias} no corresponde con los testimonios. Pierde ${R.horas.errorOrden} h y ${R.puntos.errorOrden} puntos. Revise las características.`));
    };
    limpiar();
    return [h('div', { class: 'cols base' }, h('div', {}, h('h3', {}, 'Lo que dicen los testigos'), listaPistas(testimonios(), 'Sin testimonios todavía. Pregunte «¿Cómo era esa persona?».')),
      h('form', { class: 'formulario busqueda', onsubmit: (e) => { e.preventDefault(); audio.desbloquear(); consultar(); } }, h('h3', {}, 'Características'), h('div', { class: 'campos' }, Object.entries(CATEGORIAS).map(campo)), h('button', { type: 'submit', class: 'btn pri' }, 'Buscar coincidencias ', h('small', {}, horas(R.horas.buscar))))), salida];
  }
  ir(pest);
}

// ---------- Finales ----------
function capturar() {
  if (p.orden) return cerco();
  ventana('No tiene orden de aprehensión', [h('p', {}, `Sin orden, la policía no podrá detener a nadie. La persona huirá a otra ciudad y usted perderá ${R.horas.fuga} h y ${R.puntos.fuga} puntos.`), h('div', { class: 'fila' }, boton('Buscar en la base de datos', () => { cerrarVentana(); terminal('base'); }, 'pri'), boton('Tender el cerco sin orden', cerco, 'sec'))]);
}
function cerco() {
  const loc = p.loc, hora = M.fecha(p).getUTCHours(), r = M.cercar(p); cerrarTodo(); if (r.agotado) return trasAccion(r); audio.musica('persecucion');
  cine(r.arresto ? 'Operativo policial' : 'Operativo sin orden', 'arresto', { loc, hora, orden: r.arresto }, r.arresto ? 'La policía rodea a la persona buscada, que levanta las manos. La esposan.' : 'La policía llega, pero sin orden no puede detener a nadie. La persona buscada escapa entre el humo.', () => (r.arresto ? capturada() : escapada(r)), 'La policía entra en acción.');
}
function escapada(r) {
  audio.jingle('fracaso'); trasAccion(r, () => { panel(); dialogo('El delincuente ha escapado', [['coord', 'serio', 'Se nos fue delante de las narices, {agente}. Sin orden de aprehensión la policía solo puede mirar.'], ['coord', 'neutral', 'Huyó a otra ciudad. Vuelva a hablar con la gente de aquí: alguien vio hacia dónde. Y esta vez, llegue con la orden.']], musicaLugar); });
}
function capturada() {
  const s = SOSPECHOSOS[p.caso.culpable], f = M.puntuar(p), res = M.cerrarCaso(sesion, p); audio.musica(null); audio.jingle('captura');
  const lz = h('div', { class: 'marco' }), t = h('p', { class: 'dice' }), fila = (a, b) => [h('dt', {}, a), h('dd', {}, b)];
  const v = ventana(`${s.alias}, bajo custodia`, [lz, t, h('div', { class: 'fila' }, boton('Leer el informe', () => { if (escritura) return escritura(); informe(); }, 'pri'))], { cerrar: false });
  Esc.colocar(lz); Esc.mostrar('captura', { aspecto: s.a, clave: p.caso.culpable, alias: s.alias, pieza: p.caso.pieza, fecha: dia(M.fecha(p)), ciudad: nomLoc(p.loc).split(' (')[0] }, `La policía sube a ${s.n} a un patrullero. La noticia sale en primera plana.`); escribir(t, T(p.caso.captura));
  const informe = () => { Esc.colocar($('.escena .marco')); cambiarCuerpo(v, h('dl', { class: 'datos puntos' }, ...fila('Caso resuelto', f.base), ...fila(`Tiempo sobrante (${M.restante(p)} h)`, '+' + f.tiempo), ...(p.errados ? fila(`Destinos errados (${p.errados})`, f.errados) : []), ...(p.ayudas ? fila(`Rastreos (${p.ayudas})`, f.ayudas) : []), ...(p.erroresOrden ? fila(`Órdenes erradas (${p.erroresOrden})`, f.ordenes) : []), ...(p.fugas ? fila(`Fugas sin orden (${p.fugas})`, f.fugas) : []), ...fila('Total', f.total)), h('p', {}, `Rango actual: ${M.rango(sesion)}.`, res.record && repeticion ? ' Nueva mejor marca de la sesión.' : '', res.nuevo ? ' Se abre un nuevo expediente.' : ''), h('div', { class: 'fila' }, boton('Continuar', () => { cerrarVentana(true); dialogo('Informe final', p.caso.epilogo, preguntasFinales, { musica: p.caso.id === 7 ? 'menu' : 'villana' }); }, 'pri'))); $('.ventana h2').textContent = 'Informe del caso'; };
}
function preguntasFinales() {
  const id = p.caso.id, qs = PREGUNTAS[id]; let i = 0, ok = 0; audio.musica('menu');
  const v = ventana('Repaso cultural (opcional)', [h('p', {}, 'Tres preguntas sobre lo que vio en el camino. No cambian su puntuación.'), h('div', { class: 'fila' }, boton('Responder', () => paso(), 'pri'), boton('Ir al tablero', () => salir(), 'sec'))], { cerrar: false });
  const salir = () => { if (id === 7 && !repeticion) finCampana(); else tablero(); };
  const paso = () => { if (i >= 3) return cambiarCuerpo(v, h('p', {}, `Respondió bien ${ok} de 3.`), h('div', { class: 'fila' }, boton('Terminar', salir, 'pri')));
    const [q, os, c, ex] = qs[i], res = h('div'); const bs = os.map((o, k) => boton(o, () => { bs.forEach((b, z) => { b.disabled = true; if (z === c) b.classList.add('bien'); else if (z === k) b.classList.add('mal'); }); if (k === c) { ok++; audio.jingle('descubrimiento'); } else audio.fx('error'); const sig = boton('Siguiente', () => { i++; paso(); }, 'pri'); res.append(h('p', {}, `${k === c ? 'Correcto.' : 'No es esa.'} ${ex}`), sig); sig.focus(); }));
    cambiarCuerpo(v, h('p', { class: 'cuenta' }, `Pregunta ${i + 1} de 3`), h('h3', {}, q), h('div', { class: 'preguntas' }, bs), res); };
}
function finCampana() {
  cerrarTodo(); ventana('Campaña completada', [h('div', { class: 'quien' }, cara(Arte.aspectoJugador(sesion.perfil.genero), 'alegria', 'cara grande'), h('div', {}, h('strong', {}, `${M.rango(sesion)} ${sesion.perfil.nombre}`), h('small', {}, `${M.totalSesion(sesion)} puntos en siete casos`))), h('p', {}, T('Obsidiana está ante la justicia, los inventarios son públicos y {red} se quedó sin quien la dirija. Las piezas del Meridiano se exhiben juntas por primera vez, con sus etiquetas bien escritas.')), h('p', {}, `Fichas culturales desbloqueadas: ${sesion.fichas.size} de ${Object.keys(FICHAS).length * 3}.`), h('div', { class: 'fila' }, boton('Volver al tablero', tablero, 'pri'), boton('Créditos', creditos, 'sec'))], { cerrar: false });
}
function fracaso() {
  M.cerrarCaso(sesion, p); panelFijo(); audio.musica(null); audio.jingle('fracaso');
  const lz = h('div', { class: 'marco' }), id = p.caso.id;
  ventana('El rastro se enfrió', [lz, h('p', {}, 'Se acabó el plazo y quien buscaba ya cruzó la frontera. Nunca supimos quién era. El caso sigue abierto: puede reintentarlo cuando quiera, aunque los testigos no serán los mismos.'), h('div', { class: 'fila' }, boton('Reintentar el caso', () => { cerrarTodo(); empezar(id); }, 'pri'), boton('Volver al tablero', tablero, 'sec'))], { cerrar: false });
  Esc.colocar(lz); Esc.mostrar('captura', { fecha: dia(M.fecha(p)) }, 'La persona buscada escapa. El periódico pregunta quién fue.');
}
const panelFijo = () => { const n = $('.comandos'); if (n) n.inert = true; };

// ---------- Archivo cultural ----------
function archivo(prov = null) {
  const v = ventana('Archivo cultural', '', { clase: 'ancha' }); const des = sesion?.fichas || new Set();
  const locs = (id) => Object.entries(LOCALIDADES).filter(([, l]) => l.p === id).map(([k]) => k);
  const cuenta = (id) => { const t = locs(id).flatMap((k) => [k + 0, k + 1, k + 2]); return [t.filter((x) => des.has(x)).length, t.length]; };
  const indice = () => cambiarCuerpo(v, h('p', {}, 'Las fichas básicas están abiertas. Las ampliadas se desbloquean al preguntar por cada lugar o al resolver casos.'), Object.entries(REGIONES).map(([r, x]) => h('section', { class: 'region ' + r }, h('h3', {}, x.n), h('p', {}, x.t), h('div', { class: 'provs' }, Object.entries(PROVINCIAS).filter(([, q]) => q.r === r).map(([id, q]) => { const [a, b] = cuenta(id); return h('button', { type: 'button', onclick: () => { audio.fx('clic'); una(id); } }, q.n, h('small', { 'aria-label': `${a} de ${b} fichas ampliadas` }, `${a}/${b}`)); })))));
  const una = (id) => { const q = PROVINCIAS[id]; cambiarCuerpo(v, h('div', { class: 'fila' }, boton('Todas las provincias', indice, 'sec')), h('img', { class: 'lamina', src: miniatura(locs(id)[0]), alt: `Ilustración de ${q.n}` }), h('h3', {}, q.n), h('p', {}, h('strong', {}, `${REGIONES[q.r].n}. Capital: ${q.cap}. `), q.t), locs(id).map((k) => h('section', {}, h('h4', {}, nomLoc(k)), FICHAS[k].map((f, i) => (des.has(k + i) ? h('article', { class: 'dato' }, h('strong', {}, `${f[0]}: ${f[1]}. `), f[2], h('small', {}, f[3] ? ['Fuente: ', h('a', { href: FUENTES[f[3]][1], target: '_blank', rel: 'noopener' }, FUENTES[f[3]][0])] : 'Fuente institucional pendiente de contrastar.')) : h('article', { class: 'dato sellado' }, `${f[0]}: ficha sellada. Pregunte por el lugar en ${nomLoc(k).split(' (')[0]}.`)))))); };
  prov ? una(prov) : indice();
}

// ---------- Opciones, instrucciones, créditos ----------
function aplicar() { const d = document.documentElement; d.classList.toggle('contraste', ajustes.contraste); d.classList.toggle('sin-destellos', ajustes.destellos); d.classList.toggle('sin-anim', ajustes.animaciones); d.style.setProperty('--k', ajustes.texto); audio.volumen(ajustes.musica, ajustes.efectos); audio.silenciar(ajustes.mudo); }
function opciones() {
  const chk = (k, t, s) => h('label', { class: 'ajuste' }, h('span', {}, t, s && h('small', {}, s)), h('input', { type: 'checkbox', role: 'switch', checked: ajustes[k], onchange: (e) => { ajustes[k] = e.target.checked; aplicar(); } }));
  const ran = (k, t, min, max, step) => h('label', { class: 'ajuste' }, h('span', {}, t), h('input', { type: 'range', min, max, step, value: ajustes[k], oninput: (e) => { ajustes[k] = +e.target.value; aplicar(); } }));
  const sel = (k, t, os) => h('label', { class: 'ajuste' }, h('span', {}, t), h('select', { onchange: (e) => { ajustes[k] = +e.target.value; aplicar(); } }, os.map(([x, n]) => h('option', { value: x, selected: ajustes[k] === x }, n))));
  const E = document.documentElement, puede = E.requestFullscreen || E.webkitRequestFullscreen;
  ventana('Opciones', [chk('mudo', 'Silenciar todo el sonido'), ran('musica', 'Volumen de la música', 0, 1, 0.1), ran('efectos', 'Volumen de los efectos', 0, 1, 0.1), sel('velocidad', 'Velocidad del texto', [[1, 'Lenta'], [2, 'Normal'], [3, 'Rápida'], [0, 'Instantánea']]), sel('texto', 'Tamaño del texto', [[1, 'Normal'], [1.15, 'Grande'], [1.35, 'Muy grande']]), chk('contraste', 'Alto contraste'), chk('destellos', 'Reducir destellos'), chk('animaciones', 'Reducir animaciones'),
    puede ? h('div', { class: 'ajuste' }, h('span', {}, 'Pantalla completa'), boton('Cambiar', () => { const x = document.fullscreenElement || document.webkitFullscreenElement; try { const r = x ? (document.exitFullscreen || document.webkitExitFullscreen).call(document) : puede.call(E); r?.catch?.(() => aviso('Este navegador no permite la pantalla completa aquí.')); } catch { aviso('Este navegador no permite la pantalla completa aquí.'); } }, 'sec')) : h('p', { class: 'vacio' }, 'Este dispositivo no permite la pantalla completa desde la página.'),
    h('details', { class: 'ajuste' }, h('summary', {}, 'Diagnóstico de imágenes'), h('p', {}, `Versión ${NOMBRES.version}. Cuadros dibujados: ${Esc.salud.cuadros}. Reinicios: ${Esc.salud.reinicios}. Animaciones ${ajustes.animaciones ? 'apagadas' : 'encendidas'}${matchMedia('(prefers-reduced-motion: reduce)').matches ? ' (el dispositivo pide reducir movimiento)' : ''}. Fallos: ${Esc.salud.errores.join('; ') || 'ninguno'}.`)),
    h('p', { class: 'vacio' }, 'Teclado: 1 a 4 para las acciones, flechas para moverse, Intro para elegir, Esc para cerrar y H para la ayuda. Los ajustes duran hasta cerrar la página.')]);
}
function instrucciones() {
  const s = (t, ...x) => h('section', {}, h('h3', {}, t), x.map((y) => h('p', {}, y)));
  ventana('Instrucciones', [s('Objetivo', 'Siga el rastro por el Ecuador, averigüe quién cometió el robo, consiga la orden de aprehensión y llegue al destino final antes de que venza el plazo.'),
    s('Comandos', 'Ver describe la localidad y su libreta. Viajar abre el mapa. Investigar lleva a los tres testigos del lugar. Terminal guarda el expediente, las fichas y la orden.'),
    s('Investigación y pistas', 'Cada localidad tiene tres testigos. Alguno sabe hacia dónde fue la persona y alguno la vio de cerca, pero quién sabe qué cambia en cada partida: puede ser la misma persona, o alguien que no sepa nada. Si ninguno vio nada, está fuera de la ruta: regrese.', 'Las pistas describen el próximo destino sin nombrarlo. Compárelas con la lista de destinos.'),
    s('Viajes', `El mapa ofrece destinos de todas las regiones; solo uno sigue el rastro. El transporte depende de la distancia: bus, de ${R.viaje.corta} a ${R.viaje.larga} h; avión, ${R.viaje.vuelo} h; lancha entre islas, ${R.viaje.lancha} h. Son tiempos de juego, no horarios reales.`),
    s('Tiempo', `Visitar un lugar o hacer una pregunta cuesta ${R.horas.visitar} h. Preguntar por la cultura es gratis. A las ${R.descanso.desde}:00 la agencia obliga a descansar hasta las ${R.descanso.hasta}:00, y el plazo sigue corriendo.`),
    s('Terminal y orden de aprehensión', 'En «Base de datos» escriba las características que contaron los testigos y busque. Si una sola ficha coincide con todas, puede emitir la orden.', `Cada búsqueda nueva cuesta ${R.horas.buscar} h y emitir la orden, ${R.horas.verificar} h. El juez pide al menos ${R.rasgosMinimos} testimonios. Una orden contra la persona equivocada cuesta ${R.horas.errorOrden} h y ${R.puntos.errorOrden} puntos. `),
    s('Rastros', 'Al acertar una parada, a veces verá una señal de que la persona pasó por ahí. No siempre ocurre: si no la ve, pregunte a los testigos.'),
    s('Escondite y arresto', `En el último destino verá a la persona buscada ocultarse. Pulse «Tender el cerco» para llamar a la policía. Con orden, la detienen. Sin orden, escapa a otra ciudad y usted pierde ${R.horas.fuga} h y ${R.puntos.fuga} puntos. Las animaciones se pueden saltar.`),
    s('Puntuación', `Cada caso vale ${R.puntos.base} puntos más ${R.puntos.porHora} por hora sobrante. Restan los destinos errados (${R.puntos.destinoErrado}), los rastreos directos (${R.puntos.ayudaDirecta}) , las órdenes erradas (${R.puntos.errorOrden}) y las fugas (${R.puntos.fuga}). Se conserva su mejor marca de la sesión.`),
    s('Archivo cultural', 'Reúne fichas de las 24 provincias y las cuatro regiones. Lo que cuentan los testigos sobre los lugares son datos reales con su fuente, o marcados como pendientes de contrastar; los delitos, los objetos robados y los personajes son inventados.'),
    s('Sin guardado', 'El progreso existe solo mientras la página siga abierta.')]);
}
function creditos() {
  ventana('Créditos', [h('p', {}, `${NOMBRES.juego}. Diseño, código, textos, pixel art y música originales. Homenaje a las mecánicas de los juegos de investigación de los años ochenta; no usa material de ninguno.`), h('p', {}, 'Motor: Phaser 3 (MIT). Tipografías: VT323 y Jersey 10 (SIL OFL). Contornos provinciales: Natural Earth (dominio público), simplificados.'), h('p', {}, `${NOMBRES.agencia} (${NOMBRES.agenciaLarga}) y ${NOMBRES.red} son organizaciones ficticias, sin relación con ninguna entidad real, pública o privada.`), h('h3', {}, 'Fuentes culturales consultadas'), h('ul', { class: 'simple fuentes' }, Object.values(FUENTES).map(([n, u]) => h('li', {}, h('a', { href: u, target: '_blank', rel: 'noopener' }, n))))]);
}

// ---------- Teclado, conexión y arranque ----------
document.addEventListener('keydown', (e) => {
  audio.desbloquear(); if (e.ctrlKey || e.metaKey || e.altKey) return; const campo = /INPUT|SELECT|TEXTAREA/.test(e.target.tagName);
  if (e.key === 'Escape') { if (pila.length) { e.preventDefault(); cerrarVentana(); } return; }
  if (campo) return;
  const zona = pila.at(-1)?.fondo || app;
  if (/^Arrow/.test(e.key)) { const f = [...zona.querySelectorAll('button:not([disabled]), a[href], input, select')].filter((x) => x.offsetParent); if (!f.length) return; e.preventDefault(); const i = f.indexOf(document.activeElement), n = /Down|Right/.test(e.key) ? 1 : -1; f[(i + n + f.length) % f.length].focus(); return; }
  if (e.key.toLowerCase() === 'h' && !pila.length) return instrucciones();
  if (/^[1-9]$/.test(e.key)) { const n = +e.key - 1; if (!pila.length && p) COMANDOS[n]?.[1](); else { const l = zona.querySelectorAll('.destino, .lugar, .preguntas .btn'); if (l[n] && !l[n].disabled) { l[n].focus(); l[n].click(); } } }
  if (e.key === 'Tab' && pila.length) return;
});
for (const ev of ['pointerdown', 'touchend', 'click']) document.addEventListener(ev, () => audio.desbloquear(), { passive: true }); // iOS solo activa el audio al soltar el dedo
document.addEventListener('click', (e) => { if (e.target.closest?.('.dice') && escritura) escritura(); });
document.addEventListener('visibilitychange', () => audio.pausar(document.hidden));
const red = () => { const b = $('#red'); b.hidden = navigator.onLine; };
addEventListener('online', () => { red(); aviso('Conexión recuperada', 'bien'); }); addEventListener('offline', () => { red(); aviso('Sin conexión. El juego sigue con los recursos descargados; los enlaces a fuentes no abrirán.'); });
addEventListener('beforeunload', (e) => { if (sesion) { e.preventDefault(); e.returnValue = ''; } });
async function trabajador() {
  if (!('serviceWorker' in navigator) || !/^http/.test(location.protocol) || window.SIN_SW) return;
  try {
    const r = await navigator.serviceWorker.register('./sw.js'), nueva = () => { if (navigator.serviceWorker.controller) aviso('Hay una versión nueva. Se usará cuando cierre y vuelva a abrir el juego.'); };
    const vigila = (n) => n?.addEventListener('statechange', () => n.state === 'installed' && nueva());
    if (r.waiting) nueva(); else vigila(r.installing); r.addEventListener('updatefound', () => vigila(r.installing));
  } catch { /* sin caché: el juego funciona igual en línea */ }
}
aplicar(); red();
(async () => {
  try { await Promise.all([document.fonts.load('16px VT323'), document.fonts.load('16px "Jersey 10"')]); } catch { /* fuentes del sistema */ }
  Esc.crearJuego($('#taller'), () => ajustes.animaciones, () => !ajustes.destellos); portada(); trabajador(); $('#carga')?.remove();
})();
