// Motor de reglas: funciones puras sobre un estado en memoria. Sin DOM, sin Phaser, sin persistencia.
import { REGLAS as R } from '../datos/reglas.js';
import { CONEXIONES, LOCALIDADES, PROVINCIAS } from '../datos/geografia.js';
import { CASOS } from '../datos/casos.js';
import { SOSPECHOSOS, RASGOS, NEGATIVAS, LOCALES } from '../datos/personajes.js';

const vecinos = {};
for (const [a, b, tipo] of CONEXIONES) {
  (vecinos[a] ??= []).push({ id: b, tipo, horas: R.viaje[tipo] });
  (vecinos[b] ??= []).push({ id: a, tipo, horas: R.viaje[tipo] });
}
export const destinos = (loc) => vecinos[loc] || [];
export const caso = (id) => CASOS.find((c) => c.id === id);

export const nuevaSesion = (perfil) => ({ perfil, desbloqueados: 1, mejores: {}, fichas: new Set(), jugados: new Set(), completada: false });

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
    for (let k = 0; k < 2; k++) avanzar(p, R.horas.preguntar);
    if (i === c.ruta.length - 2) { avanzar(p, R.horas.buscar); avanzar(p, R.horas.verificar); }
    avanzar(p, destinos(loc).find((d) => d.id === c.ruta[i + 1]).horas);
  });
  return Math.ceil(p.t * R.margenPlazo);
}

// ---- Partida ----
export function iniciarCaso(id) {
  const c = caso(id);
  return { caso: c, loc: c.ruta[0], t: 0, limite: plazo(c), estado: 'activo', avance: 0, pistas: [], rasgos: {}, orden: null, ultimaBusqueda: '',
    errados: 0, ayudas: 0, erroresOrden: 0, visitados: new Set(), preguntas: new Set(), viajes: [], mensajeVisto: false, puntos: 0 };
}
const activo = (p) => { if (p.estado !== 'activo') throw new Error('El caso ya terminó'); };
export const parada = (p, loc = p.loc) => p.caso.ruta.indexOf(loc);
export const esFinal = (p) => parada(p) === p.caso.ruta.length - 1;
const variante = (p, arr, n = 0) => arr[(p.caso.id * 7 + p.loc.length * 3 + p.loc.charCodeAt(1) + n) % arr.length];

export function viajar(p, dest) {
  activo(p);
  const v = destinos(p.loc).find((d) => d.id === dest);
  if (!v) throw new Error('Destino sin conexión');
  const origen = p.loc;
  p.loc = dest; p.viajes.push(dest);
  const k = parada(p);
  if (k < 0) p.errados++; else p.avance = Math.max(p.avance, k);
  return { origen, dest, ...v, ...avanzar(p, v.horas) };
}
// Lugares 0 y 1: personas. Lugar 2: inspección de rastros.
export const testigos = (loc) => LOCALES[loc];
export const costeVisita = (p, i) => (p.visitados.has(p.loc + i) ? 0 : R.horas.visitar);
export function visitar(p, i) {
  activo(p);
  if (!LOCALIDADES[p.loc].l[i]) throw new Error('Lugar inexistente');
  const coste = costeVisita(p, i);
  p.visitados.add(p.loc + i);
  const r = { tipo: i === 2 ? 'inspeccion' : 'persona', nueva: null };
  if (i === 2) {
    const k = parada(p);
    if (k < 0) r.texto = variante(p, NEGATIVAS.fueraInspeccion);
    else if (esFinal(p)) r.texto = 'Hay movimiento: pasos rápidos, una sombra que se esconde. Quien busca está en esta ciudad.';
    else { r.texto = p.caso.tramos[k].o; r.nueva = anotar(p, 'destino', r.texto, LOCALIDADES[p.loc].l[2][0], p.loc + 'o'); }
  }
  return { ...r, ...avanzar(p, coste) };
}
function anotar(p, tipo, texto, quien, id) {
  if (p.pistas.some((x) => x.id === id)) return null;
  const n = { id, tipo, texto, quien, loc: p.loc }; p.pistas.push(n); return n;
}
// Quién sabe qué: los papeles se alternan según la parada para que no sea mecánico.
export const sabeDestino = (p, i) => i === (parada(p) + p.caso.id) % 2;
export const costePregunta = (p, i, q) => (q === 'cultura' || p.preguntas.has(p.loc + i + q) ? 0 : R.horas.preguntar);
export function preguntar(p, i, q) {
  activo(p);
  if (!p.visitados.has(p.loc + i) || i > 1) throw new Error('Primero hay que visitar el lugar');
  const coste = costePregunta(p, i, q), k = parada(p), quien = testigos(p.loc)[i].n;
  p.preguntas.add(p.loc + i + q);
  const r = { util: false, nueva: null };
  if (q === 'cultura') { r.ficha = p.loc + i; r.util = true; }
  else if (k < 0) r.texto = variante(p, NEGATIVAS.fuera, i + (q === 'persona'));
  else if (q === 'destino') {
    if (esFinal(p)) { r.texto = '¿Irse? No, si está aquí mismo, en la ciudad. Lo vi hace un momento.'.replace('Lo vi', 'Le vi pasar'); r.util = true; }
    else if (sabeDestino(p, i)) { r.texto = p.caso.tramos[k].t; r.util = true; r.nueva = anotar(p, 'destino', r.texto, quien, p.loc + 't'); }
    else r.texto = variante(p, NEGATIVAS.destino, i);
  } else if (q === 'persona') {
    const cat = p.caso.rasgos[k];
    if (cat && !sabeDestino(p, i)) {
      const valor = SOSPECHOSOS[p.caso.culpable].r[cat];
      const f = RASGOS[cat][valor][1];
      r.texto = f[k % f.length]; r.util = true; r.cat = cat;
      p.rasgos[cat] = valor;
      r.nueva = anotar(p, 'persona', r.texto, quien, p.loc + 'p');
    } else r.texto = variante(p, NEGATIVAS.persona, i);
  } else throw new Error('Pregunta desconocida');
  return { ...r, ...avanzar(p, coste) };
}
export function pedirAyuda(p) {
  activo(p);
  p.ayudas++;
  const k = parada(p), ruta = p.caso.ruta; let texto;
  if (esFinal(p)) texto = p.orden ? 'El objetivo está en esta ciudad. Tienda el cerco.' : 'El objetivo está en esta ciudad, pero falta la orden de captura.';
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
export const puedeCercar = (p) => p.estado === 'activo' && esFinal(p) && p.orden === p.caso.culpable;
export function cercar(p) {
  if (!puedeCercar(p)) throw new Error('Hace falta la orden correcta y estar en el destino final');
  const r = avanzar(p, R.horas.cerco);
  if (!r.agotado) { p.estado = 'capturado'; p.puntos = puntuar(p).total; }
  return r;
}
export function puntuar(p) {
  const x = R.puntos, d = { base: x.base, tiempo: restante(p) * x.porHora, errados: -p.errados * x.destinoErrado, ayudas: -p.ayudas * x.ayudaDirecta, ordenes: -p.erroresOrden * x.errorOrden };
  d.total = Math.max(x.minimo, d.base + d.tiempo + d.errados + d.ayudas + d.ordenes);
  return d;
}
export function cerrarCaso(s, p) {
  s.jugados.add(p.caso.id);
  if (p.estado !== 'capturado') return { nuevo: false, record: false };
  const id = p.caso.id, previo = s.mejores[id] || 0, nuevo = s.desbloqueados === id && id < CASOS.length;
  s.mejores[id] = Math.max(previo, p.puntos);
  if (nuevo) s.desbloqueados = id + 1;
  if (id === CASOS.length) s.completada = true;
  for (const l of p.caso.ruta) { s.fichas.add(l + 0); s.fichas.add(l + 1); }
  return { nuevo, record: p.puntos > previo };
}
export const totalSesion = (s) => Object.values(s.mejores).reduce((a, b) => a + b, 0);
export function rango(s) {
  const t = totalSesion(s), r = R.rangos.filter(([m]) => t >= m).pop()[1];
  return s.perfil.genero === 'mujer' ? R.rangosF[r] || r : r;
}
