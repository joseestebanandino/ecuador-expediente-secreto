// Motor de reglas: funciones puras sobre un estado en memoria. Sin DOM, sin Phaser, sin persistencia.
import { REGLAS as R } from '../datos/reglas.js';
import { LOCALIDADES, PROVINCIAS, REGIONES } from '../datos/geografia.js';
import { CASOS, HILO } from '../datos/casos.js';
import { PISTAS } from '../datos/pistas.js';
import { PUNTOS } from '../datos/mapa.js';
import { SOSPECHOSOS, CATEGORIAS, RASGOS, NEGATIVAS, LOCALES } from '../datos/personajes.js';

// ---- Azar con semilla: la partida es distinta cada vez, pero reproducible en las pruebas
const dado = (n) => () => { n = (n + 0x6d2b79f5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const mezclar = (l, az) => { const r = [...l]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(az() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
const sello = (s) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7);

// ---- Viajes: se puede ir de una región a cualquier otra; el transporte depende de la distancia
export const region = (loc) => PROVINCIAS[LOCALIDADES[loc].p].r;
export const distancia = (a, b) => Math.round((Math.hypot(PUNTOS[a][0] - PUNTOS[b][0], PUNTOS[a][1] - PUNTOS[b][1]) / 41) * 111);
export function transporte(a, b) {
  const g = (region(a) === 'galapagos') + (region(b) === 'galapagos');
  const tipo = g === 2 ? 'lancha' : g ? 'vuelo' : (R.tramos.find(([km]) => distancia(a, b) <= km) || [0, 'vuelo'])[1];
  return { tipo, horas: R.viaje[tipo] };
}
// Destinos ofrecidos: el correcto, el regreso y señuelos repartidos entre las regiones. Estables mientras se está en la localidad.
export function destinos(p) {
  const k = parada(p), az = dado(p.semilla ^ sello(p.loc + p.ruta.length)), fijos = new Set();
  if (k >= 0 && k < p.ruta.length - 1) fijos.add(p.ruta[k + 1]);
  if (k < 0) fijos.add(p.ruta[p.avance]);
  const previo = p.origen; if (previo && previo !== p.loc) fijos.add(previo);
  const resto = mezclar(Object.keys(LOCALIDADES).filter((l) => l !== p.loc && !p.ruta.includes(l) && !fijos.has(l)), az), regs = mezclar(Object.keys(REGIONES), az);
  for (let i = 0; fijos.size < R.opcionesViaje && i < 60; i++) { const j = resto.findIndex((l) => region(l) === regs[i % 4]); if (j >= 0) fijos.add(resto.splice(j, 1)[0]); }
  return mezclar([...fijos], az).map((id) => ({ id, ...transporte(p.loc, id) }));
}
export const caso = (id) => CASOS.find((c) => c.id === id);

// La trama de Obsidiana avanza según el puesto en que toca cada caso, no según el caso.
export function armarCaso(id, puesto = id) {
  const c = caso(id), h = HILO[puesto]; if (!h) throw new Error('Puesto inexistente');
  return { ...c, puesto, inicio: h.inicio, intro: [...c.intro, ...h.intro], mensaje: [h.mensaje[0], [c.mensaje, h.mensaje[1]].filter(Boolean).join(' ')], epilogo: [...c.epilogo, ...h.epilogo] };
}
// Los seis primeros casos salen en orden aleatorio en cada partida; el último es siempre el de Obsidiana.
export const sortearOrden = (semilla) => [...mezclar(CASOS.slice(0, -1).map((c) => c.id), dado(semilla)), CASOS.at(-1).id];
export const nuevaSesion = (perfil, semilla = Math.floor(Math.random() * 2 ** 31)) => ({ perfil, orden: sortearOrden(semilla), desbloqueados: 1, mejores: {}, fichas: new Set(), jugados: new Set(), completada: false });

// ---- Tiempo ----
const horaInicio = (c) => +c.inicio.slice(11, 13);
export function avanzar(p, horas) {
  p.t += horas;
  let descanso = 0;
  const h = (horaInicio(p.caso) + p.t) % 24;
  if (horas > 0 && (h >= R.descanso.desde || h < R.descanso.hasta)) {
    descanso = (R.descanso.hasta - h + 24) % 24;
    p.t += descanso;
  }
  if (p.t >= p.limite && p.estado === 'activo') p.estado = 'escapado';
  return { horas, descanso, agotado: p.estado === 'escapado' };
}
export const restante = (p) => Math.max(0, p.limite - p.t);
export function fecha(p, t = p.t) {
  const d = new Date(p.caso.inicio + ':00Z'); d.setUTCHours(d.getUTCHours() + t); return d;
}
// Plazo: se simula un recorrido completo de referencia y se aplica el margen central.
export function plazo(c) {
  const p = { caso: c, t: 0, limite: Infinity, estado: 'activo' };
  c.ruta.forEach((loc, i) => {
    if (i === c.ruta.length - 1) { avanzar(p, R.horas.cerco); return; }
    for (let k = 0; k < 3; k++) avanzar(p, R.horas.visitar);
    for (let k = 0; k < 4; k++) avanzar(p, R.horas.preguntar);
    if (i === c.ruta.length - 2) { avanzar(p, R.horas.buscar); avanzar(p, R.horas.verificar); }
    avanzar(p, transporte(loc, c.ruta[i + 1]).horas);
  });
  return Math.ceil(p.t * R.margenPlazo);
}

// ---- Partida ----
// Sorteo de cada parada: quiénes saben el rumbo y quiénes vieron a la persona. Un testigo puede saber todo, una cosa o nada.
function sortear(p, k, cat, az) {
  const elegir = () => mezclar([0, 1, 2], az).slice(0, az() < 0.45 ? 2 : 1), sig = p.ruta[k + 1];
  return { rumbo: sig ? elegir() : [], persona: cat ? elegir() : [], cat, pistas: sig ? mezclar(PISTAS[sig], az) : [], frases: cat ? mezclar(RASGOS[cat][SOSPECHOSOS[p.caso.culpable].r[cat]][1], az) : [] };
}
export function iniciarCaso(id, semilla = Math.floor(Math.random() * 2 ** 31), puesto = id) {
  const c = armarCaso(id, puesto), az = dado(semilla);
  const p = { caso: c, semilla, ruta: [...c.ruta], loc: c.ruta[0], origen: null, t: 0, limite: plazo(c), estado: 'activo', avance: 0, pistas: [], rasgos: {}, orden: null, ultimaBusqueda: '',
    errados: 0, ayudas: 0, erroresOrden: 0, fugas: 0, vistos: new Set(), rastros: [], visitados: new Set(), preguntas: new Set(), viajes: [], mensajeVisto: false, puntos: 0 };
  const cats = mezclar(Object.keys(CATEGORIAS), az); while (cats.length < c.ruta.length - 1) cats.splice(1 + Math.floor(az() * cats.length), 0, null);
  p.saben = c.ruta.map((_, k) => sortear(p, k, cats[k] || null, az));
  return p;
}
const activo = (p) => { if (p.estado !== 'activo') throw new Error('El caso ya terminó'); };
export const parada = (p, loc = p.loc) => p.ruta.indexOf(loc);
export const esFinal = (p) => parada(p) === p.ruta.length - 1;
const variante = (p, arr, n = 0) => arr[(((p.semilla >>> 3) + sello(p.loc) + n * 7) >>> 0) % arr.length];

export function viajar(p, dest) {
  activo(p);
  const v = destinos(p).find((d) => d.id === dest);
  if (!v) throw new Error('Destino no disponible');
  const origen = p.loc;
  p.origen = origen; p.loc = dest; p.viajes.push(dest);
  const k = parada(p);
  if (k < 0) p.errados++; else p.avance = Math.max(p.avance, k);
  return { origen, dest, ...v, ...avanzar(p, v.horas) };
}
// La primera vez que se llega al último destino se ve a la persona esconderse.
export const hayEscondite = (p) => p.estado === 'activo' && esFinal(p) && !p.vistos.has(p.loc);
export const verEscondite = (p) => p.vistos.add(p.loc);
// Rastro: al acertar una parada intermedia, a veces (al azar) una escena confirma que la persona pasó por ahí. Una vez por localidad.
export const RASTROS = ['sombra', 'moto', 'tarjeta', 'huellas', 'vecino', 'bus'];
export function rastro(p) {
  const k = parada(p); if (p.estado !== 'activo' || k < 1 || esFinal(p) || p.vistos.has(p.loc)) return null;
  p.vistos.add(p.loc); const az = dado(p.semilla ^ sello('rastro' + p.loc)); if (az() >= R.probRastro) return null;
  const libres = RASTROS.filter((t) => !p.rastros.includes(t)), t = (libres.length ? libres : RASTROS)[Math.floor(az() * (libres.length || RASTROS.length))]; p.rastros.push(t); return t;
}

export const testigos = (loc) => LOCALES[loc];
export const costeVisita = (p, i) => (p.visitados.has(p.loc + i) ? 0 : R.horas.visitar);
export function visitar(p, i) {
  activo(p);
  if (!LOCALIDADES[p.loc].l[i]) throw new Error('Lugar inexistente');
  const coste = costeVisita(p, i);
  p.visitados.add(p.loc + i);
  return avanzar(p, coste);
}
function anotar(p, tipo, texto, quien, id) {
  if (p.pistas.some((x) => x.id === id)) return null;
  const n = { id, tipo, texto, quien, loc: p.loc }; p.pistas.push(n); return n;
}
export const costePregunta = (p, i, q) => (q === 'cultura' || p.preguntas.has(p.loc + i + q) ? 0 : R.horas.preguntar);
export function preguntar(p, i, q) {
  activo(p);
  if (!p.visitados.has(p.loc + i)) throw new Error('Primero hay que visitar el lugar');
  const coste = costePregunta(p, i, q), k = parada(p), sab = p.saben[k], quien = testigos(p.loc)[i].n;
  p.preguntas.add(p.loc + i + q);
  const r = { util: false, nueva: null };
  if (q === 'cultura') { r.ficha = p.loc + i; r.util = true; }
  else if (k < 0) r.texto = variante(p, NEGATIVAS.fuera, i + (q === 'persona' ? 1 : 0));
  else if (q === 'destino') {
    const n = sab.rumbo.indexOf(i);
    if (esFinal(p)) { r.texto = variante(p, NEGATIVAS.aqui, i); r.util = true; }
    else if (n >= 0) { r.texto = sab.pistas[n]; r.util = true; r.nueva = anotar(p, 'destino', r.texto, quien, `${p.loc}r${i}-${p.ruta.length}`); }
    else r.texto = variante(p, NEGATIVAS.destino, i);
  } else if (q === 'persona') {
    const n = sab.persona.indexOf(i);
    if (n >= 0) {
      r.texto = sab.frases[n % sab.frases.length]; r.util = true; r.cat = sab.cat;
      p.rasgos[sab.cat] = SOSPECHOSOS[p.caso.culpable].r[sab.cat];
      r.nueva = anotar(p, 'persona', r.texto, quien, p.loc + 'p' + i);
    } else r.texto = variante(p, NEGATIVAS.persona, i);
  } else throw new Error('Pregunta desconocida');
  return { ...r, ...avanzar(p, coste) };
}
export function pedirAyuda(p) {
  activo(p);
  p.ayudas++;
  const k = parada(p), ruta = p.ruta; let texto;
  if (esFinal(p)) texto = p.orden ? 'El objetivo está en esta ciudad. Tienda el cerco.' : 'El objetivo está en esta ciudad, pero falta la orden de aprehensión.';
  else {
    const sig = LOCALIDADES[ruta[k < 0 ? p.avance : k + 1]];
    texto = k < 0 ? `El rastro no pasa por aquí. La última señal firme es de ${sig.n}.` : `Cruzamos llamadas y peajes: el objetivo va hacia ${sig.n}, provincia de ${PROVINCIAS[sig.p].n}.`;
    if (k >= 0) anotar(p, 'destino', texto, 'Ayuda de la agencia', p.loc + 'a');
  }
  return { texto, ...avanzar(p, R.horas.ayudaDirecta) };
}

// ---- Identificación ----
export const listaSospechosos = (p) => Object.entries(SOSPECHOSOS).filter(([, s]) => !s.secreto || p.caso.id === 7).map(([id, s]) => ({ id, ...s }));
// Base de datos: el jugador escribe las características y el sistema devuelve las fichas que coinciden en todas.
export function buscar(p, criterio) {
  activo(p);
  const cs = Object.entries(criterio).filter(([, v]) => v);
  if (!cs.length) throw new Error('Falta alguna característica');
  const clave = JSON.stringify(cs.sort()), coste = clave === p.ultimaBusqueda ? 0 : R.horas.buscar;
  p.ultimaBusqueda = clave;
  return { resultados: listaSospechosos(p).filter((s) => cs.every(([c, v]) => s.r[c] === v)), usadas: cs.length, ...avanzar(p, coste) };
}
export function identificar(p, id) {
  activo(p);
  if (p.orden) throw new Error('Ya existe una orden');
  if (!listaSospechosos(p).some((s) => s.id === id)) throw new Error('Sospechoso no disponible');
  if (Object.keys(p.rasgos).length < R.rasgosMinimos) return { ok: false, insuficiente: true, horas: 0, descanso: 0, agotado: false };
  if (id === p.caso.culpable) {
    const r = avanzar(p, R.horas.verificar);
    if (!r.agotado) p.orden = id;
    return { ok: !r.agotado, ...r };
  }
  p.erroresOrden++;
  return { ok: false, ...avanzar(p, R.horas.errorOrden) };
}
// ---- Cerco: con orden hay arresto; sin orden, la policía no puede detener a nadie y la persona huye a otro escondite.
export const puedeCercar = (p) => p.estado === 'activo' && esFinal(p);
export function cercar(p) {
  if (!puedeCercar(p)) throw new Error('El fugitivo no está en esta localidad');
  const conOrden = p.orden === p.caso.culpable, r = avanzar(p, conOrden ? R.horas.cerco : R.horas.fuga);
  if (r.agotado) return { ...r, arresto: false };
  if (conOrden) { p.estado = 'capturado'; p.puntos = puntuar(p).total; return { ...r, arresto: true }; }
  p.fugas++;
  const az = dado(p.semilla + p.fugas * 977), aqui = p.ruta.length - 1;
  p.ruta.push(mezclar(Object.keys(LOCALIDADES).filter((l) => !p.ruta.includes(l) && region(l) !== region(p.loc) && region(l) !== 'galapagos'), az)[0]);
  // Los testigos de aquí vieron la fuga: vuelven a tener algo que contar.
  const falta = Object.keys(CATEGORIAS).filter((c) => !(c in p.rasgos));
  p.saben[aqui] = sortear(p, aqui, mezclar(falta.length ? falta : Object.keys(CATEGORIAS), az)[0], az);
  p.saben.push(sortear(p, aqui + 1, null, az));
  for (const i of [0, 1, 2]) for (const q of ['destino', 'persona']) p.preguntas.delete(p.loc + i + q);
  return { ...r, arresto: false };
}
export function puntuar(p) {
  const x = R.puntos, d = { base: x.base, tiempo: restante(p) * x.porHora, errados: -p.errados * x.destinoErrado, ayudas: -p.ayudas * x.ayudaDirecta, ordenes: -p.erroresOrden * x.errorOrden, fugas: -p.fugas * x.fuga };
  d.total = Math.max(x.minimo, d.base + d.tiempo + d.errados + d.ayudas + d.ordenes + d.fugas);
  return d;
}
export function cerrarCaso(s, p) {
  s.jugados.add(p.caso.id);
  if (p.estado !== 'capturado') return { nuevo: false, record: false };
  const id = p.caso.id, previo = s.mejores[id] || 0, puesto = s.orden.indexOf(id) + 1, nuevo = s.desbloqueados === puesto && puesto < CASOS.length;
  s.mejores[id] = Math.max(previo, p.puntos);
  if (nuevo) s.desbloqueados = puesto + 1;
  if (id === CASOS.length) s.completada = true;
  for (const l of p.ruta) for (const i of [0, 1, 2]) s.fichas.add(l + i);
  return { nuevo, record: p.puntos > previo };
}
export const totalSesion = (s) => Object.values(s.mejores).reduce((a, b) => a + b, 0);
export function rango(s) {
  const t = totalSesion(s), r = R.rangos.filter(([m]) => t >= m).pop()[1];
  return s.perfil.genero === 'mujer' ? R.rangosF[r] || r : r;
}
