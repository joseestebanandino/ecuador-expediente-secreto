import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/motor.js';
import { REGLAS as R } from '../datos/reglas.js';
import { CASOS } from '../datos/casos.js';
import { PISTAS } from '../datos/pistas.js';
import { LOCALIDADES, PROVINCIAS, REGIONES } from '../datos/geografia.js';
import { SOSPECHOSOS, RASGOS, LOCALES } from '../datos/personajes.js';
import { FICHAS, FUENTES, PREGUNTAS } from '../datos/cultura.js';
import { PROVS, PUNTOS, RLE, ANCHO, ALTO } from '../datos/mapa.js';
import { ENCUENTROS, vestir } from '../js/encuentros.js';
import { POSES } from '../js/pincel.js';

const resolver = (id, estilo = 'rapido', semilla = id * 31) => {
  const p = M.iniciarCaso(id, semilla), n = p.ruta.length;
  for (let k = 0; k < n - 1; k++) {
    for (let i = 0; i < 3; i++) {
      const r = p.saben[k].rumbo.includes(i), q = p.saben[k].persona.includes(i);
      if (estilo === 'todo') { M.visitar(p, i); M.preguntar(p, i, 'destino'); M.preguntar(p, i, 'persona'); }
      else if (r || q) { M.visitar(p, i); if (r) assert.ok(M.preguntar(p, i, 'destino').util); if (q) assert.ok(M.preguntar(p, i, 'persona').util); }
      if (p.estado !== 'activo') return p;
    }
    if (k === n - 2) { assert.equal(M.buscar(p, p.rasgos).resultados.length, 1); assert.ok(M.identificar(p, p.caso.culpable).ok); }
    M.viajar(p, p.ruta[k + 1]);
  }
  assert.ok(M.cercar(p).arresto);
  return p;
};

test('24 provincias, 4 regiones, datos completos', () => {
  assert.equal(Object.keys(PROVINCIAS).length, 24);
  assert.equal(Object.keys(REGIONES).length, 4);
  for (const [id, p] of Object.entries(PROVINCIAS)) {
    assert.ok(REGIONES[p.r]); assert.ok(p.t.length > 40);
    assert.ok(Object.values(LOCALIDADES).some((l) => l.p === id), id);
  }
  for (const [id, l] of Object.entries(LOCALIDADES)) {
    assert.equal(l.l.length, 3); assert.equal(LOCALES[id].length, 3, id); assert.equal(FICHAS[id].length, 3); assert.equal(PISTAS[id].length, 4); assert.ok(PUNTOS[id], id);
    for (const f of FICHAS[id]) assert.ok(f[3] === null || FUENTES[f[3]], id + f[3]);
  }
  const nombres = Object.values(LOCALES).flat().map((x) => x.n); assert.equal(new Set(nombres).size, nombres.length, 'cada testigo pertenece a una sola localidad');
  assert.equal(LOCALIDADES.urcuqui.p, 'imbabura'); assert.equal(LOCALIDADES.yachay.p, 'imbabura');
  for (const [l, r] of [['ibarra', 'físico'], ['pujili', 'allullas'], ['urcuqui', 'físico']]) assert.ok(!LOCALES[l].some((x) => x.rol.includes(r)), l);
});
test('cada localidad tiene ilustración propia', async () => { const { PAISAJES } = await import('../js/paisajes.js'); assert.deepEqual(Object.keys(PAISAJES).sort(), Object.keys(LOCALIDADES).sort()); });
test('mapa: cada localidad cae dentro de su provincia', () => {
  const g = []; for (const s of RLE.split(' ')) { const [a, b] = s.includes(':') ? s.split(':') : [0, s]; for (let i = parseInt(b, 16); i--;) g.push(+a); }
  assert.equal(g.length, ANCHO * ALTO); assert.equal(new Set(g).size, 25);
  for (const [id, [x, y]] of Object.entries(PUNTOS)) {
    let ok = false;
    for (let dx = -4; dx <= 4; dx++) for (let dy = -4; dy <= 4; dy++) if (PROVS[g[(y + dy) * ANCHO + x + dx] - 1] === LOCALIDADES[id].p) ok = true;
    assert.ok(ok, id);
  }
});
test('casos: 7-8 paradas, siempre cambian de región, cubren las 24 provincias, las 30 localidades y a todos los delincuentes', () => {
  assert.equal(CASOS.length, 7);
  const locs = new Set(), culp = new Set();
  for (const c of CASOS) {
    assert.ok(c.ruta.length >= 7 && c.ruta.length <= 8); assert.equal(new Set(c.ruta).size, c.ruta.length);
    c.ruta.forEach((l, i) => { locs.add(l); if (i) assert.notEqual(M.region(c.ruta[i - 1]), M.region(l), `${c.id}: ${c.ruta[i - 1]}→${l}`); });
    culp.add(c.culpable); assert.equal(PREGUNTAS[c.id].length, 3); for (const q of PREGUNTAS[c.id]) assert.ok(q[2] < q[1].length);
  }
  assert.equal(locs.size, 30); assert.equal(culp.size, 7);
});
test('destinos ofrecidos: estables, incluyen el correcto o el regreso, y mezclan regiones', () => {
  for (let s = 1; s < 60; s++) {
    const p = M.iniciarCaso((s % 7) + 1, s * 7919), d = M.destinos(p);
    assert.deepEqual(d, M.destinos(p)); assert.equal(d.length, R.opcionesViaje); assert.ok(d.some((x) => x.id === p.ruta[1])); assert.equal(new Set(d.map((x) => x.id)).size, d.length);
    assert.ok(new Set(d.map((x) => M.region(x.id))).size >= 3); for (const l of p.ruta.slice(2)) assert.ok(!d.some((x) => x.id === l), 'no revela paradas futuras');
    const mal = d.find((x) => !p.ruta.includes(x.id)); M.viajar(p, mal.id); assert.ok(M.destinos(p).some((x) => x.id === p.ruta[0]), 'siempre se puede volver'); assert.equal(p.errados, 1);
  }
});
test('pistas: no nombran el destino, no se repiten y no usan rumbos cardinales', () => {
  const v = new Set();
  for (const [l, ps] of Object.entries(PISTAS)) for (const s of ps) { assert.ok(!s.includes(LOCALIDADES[l].n.split(' (')[0]), `${l}: ${s}`); assert.ok(!v.has(s)); v.add(s); assert.ok(!/al (norte|sur|este|oeste)/.test(s), s); }
});
test('ningún texto previo a la captura nombra a quien se busca, en cualquier puesto', () => {
  for (const c of CASOS) for (const n of c.id === 7 ? [7] : [1, 2, 3, 4, 5, 6]) {
    const x = M.armarCaso(c.id, n), s = SOSPECHOSOS[c.culpable], [nom, ape] = s.n.split(' '), t = [x.resumen, x.titulo, x.mensaje[1], ...x.intro.map((l) => l[2])].join(' ');
    if (c.id === 7) { assert.ok(!t.includes(nom)); continue; } for (const w of [nom, ape, s.alias]) assert.ok(!t.includes(w), `${c.id} en ${n}: ${w}`);
  }
});
test('orden de los casos: aleatorio, completo y con Obsidiana siempre al final', () => {
  const primeros = new Set(), ordenes = new Set();
  for (let s = 0; s < 300; s++) { const o = M.sortearOrden(s * 7919); assert.equal(o.at(-1), 7); assert.equal(CASOS.find((c) => c.id === o.at(-1)).culpable, 'obsidiana'); assert.deepEqual([...o].sort(), [1, 2, 3, 4, 5, 6, 7]); primeros.add(o[0]); ordenes.add(o.join()); }
  assert.equal(primeros.size, 6); assert.ok(ordenes.size > 150);
});
test('historia: las fechas avanzan con el puesto y ningún caso anuncia un puesto que quizá no le toque', () => {
  let antes = ''; for (let n = 1; n <= 7; n++) { const c = M.armarCaso(n === 7 ? 7 : (n % 6) + 1, n); assert.ok(c.inicio > antes); antes = c.inicio; assert.equal(c.puesto, n); assert.ok(c.mensaje[1].length > 40 && c.epilogo.length); }
  for (const c of CASOS.slice(0, 6)) { const t = [c.resumen, c.mensaje, ...c.intro.map((l) => l[2]), ...c.epilogo.map((l) => l[2])].join(' '); assert.ok(!/primera pieza|segunda pieza|tercera pieza|quinta pieza|sexta pieza|Obsidiana|Quintanar|otra vez/i.test(t), `caso ${c.id}: ${t.match(/.{20}(primera pieza|segunda pieza|quinta pieza|sexta pieza|Obsidiana|Quintanar|otra vez).{10}/i)}`); }
});
test('encuentros: las 90 personas tienen escena propia con pose válida', () => {
  let n = 0; for (const [l, ps] of Object.entries(LOCALES)) { assert.equal(ENCUENTROS[l].length, 3, l); ps.forEach((_, i) => { const e = ENCUENTROS[l][i]; assert.ok(POSES[e.p[4]], `${l} ${i}: ${e.p[4]}`); assert.equal(typeof e.f, 'function'); assert.ok(vestir(l, i).piel); n++; }); }
  assert.equal(n, 90);
});
test('testigos: quién sabe qué cambia entre partidas, sin patrón fijo y sin callejones', () => {
  const rumbo = [0, 0, 0], persona = [0, 0, 0]; let ambos = 0, nada = 0, tot = 0;
  for (let s = 0; s < 400; s++) { const p = M.iniciarCaso((s % 7) + 1, s * 104729); p.saben.slice(0, -1).forEach((x) => { assert.ok(x.rumbo.length >= 1); for (const i of [0, 1, 2]) { const a = x.rumbo.includes(i), b = x.persona.includes(i); rumbo[i] += a; persona[i] += b; ambos += a && b; nada += !a && !b; tot++; } }); assert.equal(p.saben.filter((x) => x.cat).length, 6); }
  for (const l of [rumbo, persona]) assert.ok(Math.max(...l) / Math.min(...l) < 1.15, l.join());
  assert.ok(ambos / tot > 0.12 && nada / tot > 0.12, `${ambos / tot} ${nada / tot}`);
});
test('evidencias: cinco señas cualesquiera bastan para identificar a cada culpable', () => {
  for (const c of CASOS) { const r = SOSPECHOSOS[c.culpable].r; for (const fuera of Object.keys(r)) { const n = Object.entries(SOSPECHOSOS).filter(([, s]) => (!s.secreto || c.id === 7) && Object.keys(r).every((k) => k === fuera || s.r[k] === r[k])); assert.equal(n.length, 1, `${c.id} sin ${fuera}`); } }
  for (const s of Object.values(SOSPECHOSOS)) for (const [k, v] of Object.entries(s.r)) assert.ok(RASGOS[k][v], k + v);
});
test('los siete casos se completan a tiempo, incluso preguntando todo a todos', () => {
  for (const c of CASOS) for (let s = 1; s < 12; s++) {
    const p = resolver(c.id, 'rapido', s * 977), q = resolver(c.id, 'todo', s * 977);
    assert.equal(p.estado, 'capturado'); assert.equal(q.estado, 'capturado', `caso ${c.id} semilla ${s}`); assert.ok(p.puntos >= q.puntos); assert.ok(M.restante(p) >= 24, `${c.id}: ${M.restante(p)}`);
  }
});
test('orden de captura: exige evidencias, rechaza al inocente y penaliza', () => {
  const p = M.iniciarCaso(1);
  assert.ok(M.identificar(p, 'colibri').insuficiente); assert.equal(p.t, 0); assert.equal(p.orden, null);
  p.rasgos = { cabello: 'negro', sexo: 'hombre', objeto: 'guantes' };
  const r = M.identificar(p, 'tito'); assert.equal(r.ok, false); assert.equal(p.orden, null); assert.equal(p.erroresOrden, 1); assert.equal(p.t, R.horas.errorOrden);
  assert.throws(() => M.identificar(p, 'obsidiana'));
  assert.ok(M.identificar(p, 'colibri').ok); assert.throws(() => M.identificar(p, 'colibri'));
  assert.throws(() => M.cercar(p), /no está/);
});
test('base de datos: coincide en todas las características y cobra una sola vez', () => {
  const p = M.iniciarCaso(1, 5); assert.throws(() => M.buscar(p, {}));
  const a = M.buscar(p, { sexo: 'hombre', cabello: '' }); assert.ok(a.resultados.length > 3); assert.equal(p.t, 1);
  M.buscar(p, { sexo: 'hombre' }); assert.equal(p.t, 1);
  assert.equal(M.buscar(p, { sexo: 'mujer', cabello: 'rojizo', objeto: 'radio' }).resultados.length, 0);
});
test('sin orden la persona huye a otro escondite y el caso sigue siendo resoluble', () => {
  for (let s = 1; s < 40; s++) {
    const p = M.iniciarCaso((s % 7) + 1, s * 13); for (const l of p.caso.ruta.slice(1)) M.viajar(p, l);
    assert.ok(M.hayEscondite(p)); M.verEscondite(p); assert.ok(!M.hayEscondite(p));
    const loc = p.loc, r = M.cercar(p); assert.equal(r.arresto, false); assert.equal(p.estado, 'activo'); assert.equal(p.fugas, 1); assert.ok(!M.esFinal(p)); assert.throws(() => M.cercar(p));
    const k = M.parada(p), i = p.saben[k].rumbo[0]; M.visitar(p, i); assert.ok(M.preguntar(p, i, 'destino').util); assert.notEqual(M.region(p.ruta.at(-1)), M.region(loc));
    p.rasgos = { sexo: 1, cabello: 1, objeto: 1 }; assert.ok(M.identificar(p, p.caso.culpable).ok); M.viajar(p, p.ruta.at(-1)); assert.ok(M.hayEscondite(p)); assert.ok(M.cercar(p).arresto); assert.equal(M.puntuar(p).fugas, -R.puntos.fuga);
  }
});
test('plazo agotado: el caso termina y se puede reintentar', () => {
  const s = M.nuevaSesion({ genero: 'mujer' }), p = M.iniciarCaso(1);
  let n = 0; while (p.estado === 'activo' && n++ < 500) M.viajar(p, M.destinos(p)[0].id);
  assert.equal(p.estado, 'escapado'); assert.throws(() => M.viajar(p, 'quito'));
  M.cerrarCaso(s, p); assert.equal(s.desbloqueados, 1); assert.deepEqual(s.mejores, {});
  assert.equal(M.iniciarCaso(1).estado, 'activo');
});
test('campaña: desbloqueo progresivo, mejor puntuación y rango final', () => {
  const s = M.nuevaSesion({ genero: 'mujer' });
  for (let n = 1; n <= 7; n++) { assert.equal(s.desbloqueados, n); M.cerrarCaso(s, resolver(s.orden[n - 1])); }
  assert.ok(s.completada); assert.equal(Object.keys(s.mejores).length, 7);
  const p = resolver(1); p.puntos = 100; const antes = s.mejores[1]; M.cerrarCaso(s, p); assert.equal(s.mejores[1], antes); assert.equal(s.desbloqueados, 7);
  assert.ok(M.totalSesion(s) > 7000);
});
test('repetir una visita o pregunta no cuesta tiempo; la cultura es gratis; viajar respeta conexiones', () => {
  const p = M.iniciarCaso(1, 3); M.visitar(p, 0); const t = p.t; M.visitar(p, 0); M.preguntar(p, 0, 'cultura'); assert.equal(p.t, t);
  M.preguntar(p, 0, 'destino'); M.preguntar(p, 0, 'destino'); assert.equal(p.t, t + 1);
  assert.throws(() => M.viajar(p, 'noexiste')); assert.throws(() => M.preguntar(p, 1, 'destino'));
});
test('juego aleatorio: nunca se alcanza un estado imposible', () => {
  let x = 7; const az = (n) => (x = (x * 1103515245 + 12345) % 2147483648) % n;
  for (let j = 0; j < 700; j++) {
    const p = M.iniciarCaso((j % 7) + 1, j * 7 + 1); let n = 0;
    while (p.estado === 'activo' && n++ < 400) {
      const antes = p.t, a = az(9);
      if (a < 3) M.visitar(p, a); else if (a < 5) { const i = az(3); if (p.visitados.has(p.loc + i)) M.preguntar(p, i, ['destino', 'persona', 'cultura'][az(3)]); }
      else if (a === 5 && !p.orden) { const l = M.listaSospechosos(p); M.identificar(p, l[az(l.length)].id); }
      else if (a === 6 && !az(4)) M.pedirAyuda(p); else if (M.puedeCercar(p)) M.cercar(p);
      else { const d = M.destinos(p); M.viajar(p, d[az(d.length)].id); }
      assert.ok(p.t >= antes); assert.ok(p.orden === null || p.orden === p.caso.culpable);
      if (p.estado === 'activo') { const h = M.fecha(p).getUTCHours(); assert.ok(h >= 7 && h < 23, 'hora ' + h); assert.ok(p.t < p.limite); }
    }
    assert.notEqual(p.estado, 'activo');
    if (p.estado === 'capturado') assert.ok(p.puntos >= R.puntos.minimo);
  }
});

test('rastros: solo en paradas acertadas, una vez por lugar, al azar y nunca en ciudades equivocadas', () => {
  let si = 0, no = 0; const tipos = new Set();
  for (let s = 1; s < 200; s++) {
    const p = M.iniciarCaso((s % 7) + 1, s * 4099); assert.equal(M.rastro(p), null, 'en el origen no hay rastro');
    const mal = M.destinos(p).find((d) => !p.ruta.includes(d.id)); M.viajar(p, mal.id); assert.equal(M.rastro(p), null); M.viajar(p, p.ruta[0]);
    for (const l of p.ruta.slice(1)) { M.viajar(p, l); const t = M.rastro(p); if (M.esFinal(p)) assert.equal(t, null); else { t ? (si++, tipos.add(t)) : no++; assert.equal(M.rastro(p), null, 'no se repite'); } }
  }
  assert.equal(tipos.size, M.RASTROS.length); assert.ok(Math.abs(si / (si + no) - R.probRastro) < 0.06, `${si / (si + no)}`);
});
