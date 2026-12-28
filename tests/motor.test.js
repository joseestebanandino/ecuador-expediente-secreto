import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/motor.js';
import { REGLAS as R } from '../datos/reglas.js';
import { CASOS } from '../datos/casos.js';
import { LOCALIDADES, PROVINCIAS, REGIONES, CONEXIONES } from '../datos/geografia.js';
import { SOSPECHOSOS, RASGOS, LOCALES } from '../datos/personajes.js';
import { FICHAS, FUENTES, PREGUNTAS } from '../datos/cultura.js';
import { PROVS, PUNTOS, RLE, ANCHO, ALTO } from '../datos/mapa.js';

const resolver = (id, estilo = 'completo') => {
  const p = M.iniciarCaso(id), ruta = p.caso.ruta;
  for (let k = 0; k < ruta.length - 1; k++) {
    const a = M.sabeDestino(p, 0) ? 0 : 1;
    if (estilo === 'completo') M.visitar(p, 2);
    M.visitar(p, a); M.preguntar(p, a, 'destino');
    if (p.caso.rasgos[k]) { M.visitar(p, 1 - a); M.preguntar(p, 1 - a, 'persona'); }
    if (k === ruta.length - 2) assert.ok(M.identificar(p, p.caso.culpable).ok);
    M.viajar(p, ruta[k + 1]);
  }
  M.cercar(p);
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
    assert.equal(l.l.length, 3); assert.equal(LOCALES[id].length, 2, id); assert.equal(FICHAS[id].length, 2); assert.ok(PUNTOS[id], id);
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
test('red de viajes: válida, sin duplicados y conexa', () => {
  const v = new Set();
  for (const [a, b, t] of CONEXIONES) { assert.ok(LOCALIDADES[a] && LOCALIDADES[b] && R.viaje[t]); const k = [a, b].sort().join(); assert.ok(!v.has(k), k); v.add(k); }
  const vis = new Set(['quito']), q = ['quito'];
  while (q.length) for (const d of M.destinos(q.pop())) if (!vis.has(d.id)) { vis.add(d.id); q.push(d.id); }
  assert.equal(vis.size, Object.keys(LOCALIDADES).length);
});
test('casos: rutas conectadas, 7-8 paradas, 24 provincias y todos los delincuentes', () => {
  assert.equal(CASOS.length, 7);
  const provs = new Set(), culp = new Set();
  for (const c of CASOS) {
    assert.ok(c.ruta.length >= 7 && c.ruta.length <= 8); assert.equal(new Set(c.ruta).size, c.ruta.length);
    assert.equal(c.tramos.length, c.ruta.length - 1); assert.equal(c.rasgos.length, c.ruta.length);
    c.ruta.forEach((l, i) => { provs.add(LOCALIDADES[l].p); if (i) assert.ok(M.destinos(c.ruta[i - 1]).some((d) => d.id === l), `${c.id}: ${c.ruta[i - 1]}→${l}`); });
    culp.add(c.culpable); assert.equal(PREGUNTAS[c.id].length, 3);
    for (const q of PREGUNTAS[c.id]) assert.ok(q[2] < q[1].length);
  }
  assert.equal(provs.size, 24); assert.equal(culp.size, 7);
});
test('pistas: no nombran literalmente el destino ni se repiten', () => {
  const vistos = new Set();
  for (const c of CASOS) c.tramos.forEach((x, i) => {
    const n = LOCALIDADES[c.ruta[i + 1]].n.split(' (')[0];
    for (const s of [x.t, x.o]) { assert.ok(!s.includes(n), `${c.id} ${n}: ${s}`); assert.ok(!vistos.has(s)); vistos.add(s); }
  });
});
test('evidencias: identifican a una sola persona y bastan antes del final', () => {
  for (const c of CASOS) {
    const cats = new Set(c.rasgos.slice(0, -1).filter(Boolean)), r = SOSPECHOSOS[c.culpable].r;
    assert.ok(cats.size >= R.rasgosMinimos);
    const n = Object.entries(SOSPECHOSOS).filter(([, s]) => (!s.secreto || c.id === 7) && [...cats].every((k) => s.r[k] === r[k]));
    assert.equal(n.length, 1, `caso ${c.id}`);
  }
  for (const s of Object.values(SOSPECHOSOS)) for (const [k, v] of Object.entries(s.r)) assert.ok(RASGOS[k][v], k + v);
});
test('los siete casos se completan dentro del plazo y con holgura', () => {
  for (const c of CASOS) {
    const p = resolver(c.id);
    assert.equal(p.estado, 'capturado'); assert.ok(M.restante(p) >= 12, `caso ${c.id}: ${M.restante(p)}h`);
    const q = resolver(c.id, 'rapido'); assert.ok(q.puntos >= p.puntos);
  }
});
test('orden de captura: exige evidencias, rechaza al inocente y penaliza', () => {
  const p = M.iniciarCaso(1);
  assert.ok(M.identificar(p, 'colibri').insuficiente); assert.equal(p.t, 0); assert.equal(p.orden, null);
  p.rasgos = { cabello: 'negro', sexo: 'hombre', objeto: 'guantes' };
  const r = M.identificar(p, 'tito'); assert.equal(r.ok, false); assert.equal(p.orden, null); assert.equal(p.erroresOrden, 1); assert.equal(p.t, R.horas.errorOrden);
  assert.throws(() => M.identificar(p, 'obsidiana'));
  assert.ok(M.identificar(p, 'colibri').ok); assert.throws(() => M.identificar(p, 'colibri'));
  assert.throws(() => M.cercar(p), /destino final/);
});
test('base de datos: coincide en todas las características, cobra una vez y es unívoca con los testimonios', () => {
  const p = M.iniciarCaso(1); assert.throws(() => M.buscar(p, {}));
  const a = M.buscar(p, { sexo: 'hombre', cabello: '' }); assert.ok(a.resultados.length > 3); assert.equal(p.t, 1);
  M.buscar(p, { sexo: 'hombre' }); assert.equal(p.t, 1);
  for (const c of CASOS) { const q = M.iniciarCaso(c.id), r = SOSPECHOSOS[c.culpable].r, cr = Object.fromEntries(c.rasgos.slice(0, -1).filter(Boolean).map((k) => [k, r[k]])); assert.deepEqual(M.buscar(q, cr).resultados.map((s) => s.id), [c.culpable], 'caso ' + c.id); }
  assert.equal(M.buscar(p, { sexo: 'mujer', cabello: 'rojizo', objeto: 'radio' }).resultados.length, 0);
});
test('sin orden no hay captura, pero en el destino final aún se puede resolver', () => {
  const p = M.iniciarCaso(3);
  for (const l of p.caso.ruta.slice(1)) M.viajar(p, l);
  assert.throws(() => M.cercar(p)); assert.equal(p.estado, 'activo');
});
test('plazo agotado: el caso termina y se puede reintentar', () => {
  const s = M.nuevaSesion({ genero: 'mujer' }), p = M.iniciarCaso(1);
  let n = 0; while (p.estado === 'activo' && n++ < 500) M.viajar(p, p.loc === 'quito' ? 'otavalo' : 'quito');
  assert.equal(p.estado, 'escapado'); assert.throws(() => M.viajar(p, 'quito'));
  M.cerrarCaso(s, p); assert.equal(s.desbloqueados, 1); assert.deepEqual(s.mejores, {});
  assert.equal(M.iniciarCaso(1).estado, 'activo');
});
test('campaña: desbloqueo progresivo, mejor puntuación y rango final', () => {
  const s = M.nuevaSesion({ genero: 'mujer' });
  for (let id = 1; id <= 7; id++) { assert.equal(s.desbloqueados, id); M.cerrarCaso(s, resolver(id)); }
  assert.ok(s.completada); assert.equal(Object.keys(s.mejores).length, 7);
  const p = resolver(1); p.puntos = 100; const antes = s.mejores[1]; M.cerrarCaso(s, p); assert.equal(s.mejores[1], antes); assert.equal(s.desbloqueados, 7);
  assert.ok(M.totalSesion(s) > 7000);
});
test('repetir una visita o pregunta no cuesta tiempo; la cultura es gratis; viajar respeta conexiones', () => {
  const p = M.iniciarCaso(1); M.visitar(p, 0); const t = p.t; M.visitar(p, 0); M.preguntar(p, 0, 'cultura'); assert.equal(p.t, t);
  M.preguntar(p, 0, 'destino'); M.preguntar(p, 0, 'destino'); assert.equal(p.t, t + 1);
  assert.throws(() => M.viajar(p, 'macas')); assert.throws(() => M.preguntar(p, 1, 'destino'));
});
test('juego aleatorio: nunca se alcanza un estado imposible', () => {
  let x = 7; const az = (n) => (x = (x * 1103515245 + 12345) % 2147483648) % n;
  for (let j = 0; j < 700; j++) {
    const p = M.iniciarCaso((j % 7) + 1); let n = 0;
    while (p.estado === 'activo' && n++ < 400) {
      const antes = p.t, a = az(9);
      if (a < 3) M.visitar(p, a); else if (a < 5) { if (p.visitados.has(p.loc + (a - 3))) M.preguntar(p, a - 3, ['destino', 'persona', 'cultura'][az(3)]); }
      else if (a === 5 && !p.orden) { const l = M.listaSospechosos(p); M.identificar(p, l[az(l.length)].id); }
      else if (a === 6 && !az(4)) M.pedirAyuda(p); else if (M.puedeCercar(p)) M.cercar(p);
      else { const d = M.destinos(p.loc); M.viajar(p, d[az(d.length)].id); }
      assert.ok(p.t >= antes); assert.ok(p.orden === null || p.orden === p.caso.culpable);
      if (p.estado === 'activo') { const h = M.fecha(p).getUTCHours(); assert.ok(h >= 7 && h < 23, 'hora ' + h); assert.ok(p.t < p.limite); }
    }
    assert.notEqual(p.estado, 'activo');
    if (p.estado === 'capturado') assert.ok(p.puntos >= R.puntos.minimo);
  }
});
