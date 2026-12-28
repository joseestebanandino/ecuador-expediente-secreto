// Escenas de Phaser: portada, lugar, mapa, viaje, persecución, arresto y captura.
// Un único lienzo de 960x540 que la interfaz coloca donde haga falta. Las coordenadas de las escenas son de 480x270 (cámara con zoom 2).
import * as Arte from './arte.js';
import * as Cine from './cine.js';
import { LOCALIDADES, PROVINCIAS } from '../datos/geografia.js';

/* global Phaser */
let juego, reducir = () => false, destellos = () => true, activa = null;
const corto = (l) => LOCALIDADES[l].n.split(' (')[0];
const tex = (s, k, c) => { if (!s.textures.exists(k)) s.textures.addCanvas(k, c()); return k; };
const LETRA = { fontFamily: 'VT323', fontSize: '20px', color: '#fff3d6', backgroundColor: '#1a1026', padding: { x: 8, y: 2 }, resolution: 2 };

class Base extends Phaser.Scene {
  iniciar(alTerminar) { this.cameras.main.setZoom(2).setScroll(-240, -135); activa = this; this.tic = null; let ya = false; this.fin = () => { if (!ya) { ya = true; alTerminar?.(); } }; }
  update(_, dt) { this.tic?.(Math.min(dt, 60)); }
  img(x, y, k) { return this.add.image(x, y, k).setScale(0.5); }                      // ilustraciones pintadas al doble
  fondo(k, c) { return this.img(0, 0, tex(this, k, c)).setOrigin(0); }
  // Guardar solo las últimas localidades pintadas para no llenar la memoria del teléfono
  lugar(loc) {
    const l = (this.registry.get('lugares') || []).filter((x) => x !== loc); l.push(loc);
    while (l.length > 6) { const v = 'l-' + l.shift(); if (this.textures.exists(v)) this.textures.remove(v); }
    this.registry.set('lugares', l); return this.fondo('l-' + loc, () => Arte.escena(loc));
  }
  suelo(loc) { if (['babahoyo', 'cuenca', 'nuevaloja', 'coca', 'tena', 'zamora', 'puyo'].includes(loc)) this.img(0, 234, tex(this, 'muelle', Cine.muelle)).setOrigin(0); }
  noche(hora) { const n = hora >= 19 || hora < 7 ? 0.28 : hora >= 17 ? 0.08 : 0; if (n) this.add.rectangle(0, 0, 480, 270, 0x0b1040, n).setOrigin(0); return n > 0.2; }
  cartel(t, y = 26, color = '#ffd166') { const c = this.add.text(240, y, t, { ...LETRA, fontSize: '26px', color }).setOrigin(0.5).setDepth(50); if (!reducir()) { c.setScale(0.2); this.tweens.add({ targets: c, scale: 1, duration: 260, ease: 'Back.easeOut' }); } return c; }
  // Personaje con fotogramas: actor.pose('correr') lo anima; actor.pose('rendido') lo deja quieto.
  actor(clave, ropa, x, y, k = 1.7, dir = 1) {
    const s = this, im = s.add.image(x, y, '__DEFAULT').setOrigin(0.5, Cine.PIE / Cine.MARCO), som = s.add.ellipse(x, y, 26 * k, 5 * k, 0x150f28, 0.32); let reloj = null;
    const poner = (n, i, extra) => { const p = Cine.POSES[n], q = Array.isArray(p) ? p[i % p.length] : p; im.setTexture(tex(s, `a-${clave}-${n}${i}-${k}${extra ? 'x' : ''}`, () => Cine.fotograma({ ...ropa, ...extra }, q, k))).setScale(0.5); };
    const a = { im, som, x: () => im.x, mira(d) { im.setFlipX(d < 0); return a; },
      pose(n, extra) { reloj?.remove(); reloj = null; let i = 0; poner(n, 0, extra); if (Array.isArray(Cine.POSES[n])) reloj = s.time.addEvent({ delay: n === 'correr' ? 70 : 150, loop: true, callback: () => poner(n, ++i, extra) }); return a; },
      ir(X, ms, luego, ease = 'Linear') { s.tweens.add({ targets: [im, som], x: X, duration: ms, ease, onComplete: () => luego?.() }); return a; },
      salta(alto = 40, ms = 460) { s.tweens.add({ targets: im, y: y - alto, duration: ms / 2, yoyo: true, ease: 'Quad.easeOut' }); s.tweens.add({ targets: som, scaleX: 0.6, alpha: 0.5, duration: ms / 2, yoyo: true }); return a; },
      quitar() { reloj?.remove(); im.destroy(); som.destroy(); } };
    som.setDepth(9); im.setDepth(10); a.mira(dir); return a;
  }
  humo(x, y, n = 14, color = 0xe8e2ee) { for (let i = 0; i < n; i++) { const c = this.add.circle(x + (Math.random() - 0.5) * 20, y - Math.random() * 40, 5 + Math.random() * 7, color, 0.85).setDepth(20); this.tweens.add({ targets: c, x: c.x + (Math.random() - 0.5) * 70, y: c.y - 16 - Math.random() * 30, scale: 2, alpha: 0, duration: 700 + Math.random() * 500, onComplete: () => c.destroy() }); } }
  polvo(x, y) { const c = this.add.circle(x, y, 2 + Math.random() * 2, 0xe6d3b0, 0.6).setDepth(8); this.tweens.add({ targets: c, x: x - 24 - Math.random() * 20, y: y - 6 - Math.random() * 6, scale: 2.4, alpha: 0, duration: 520, onComplete: () => c.destroy() }); }
  luces() { if (!destellos() || reducir()) return; [[20, 0xd7263d], [460, 0x3a86ff]].forEach(([x, c], i) => { const l = this.add.circle(x, 200, 90, c, 0.06).setDepth(6); this.tweens.add({ targets: l, alpha: 0.24, duration: 700, delay: i * 700, yoyo: true, repeat: -1 }); }); }
  luego(ms, f) { this.time.delayedCall(ms, f); }
}
class Portada extends Base {
  constructor() { super('portada'); }
  create() {
    this.iniciar(); this.fondo('portada', Arte.portada);
    if (reducir()) return;
    for (let i = 0; i < 26; i++) { const e = this.add.rectangle(Math.random() * 480, Math.random() * 110, 1.5, 1.5, 0xffffff, 0.9); this.tweens.add({ targets: e, alpha: 0.15, duration: 900 + Math.random() * 2200, yoyo: true, repeat: -1 }); }
    const b = this.add.circle(337, 160, 14, 0x6de0d2, 0.3); this.tweens.add({ targets: b, scale: 1.8, alpha: 0.05, duration: 1500, yoyo: true, repeat: -1 });
  }
}
// Vida propia de cada lugar: gente que cruza la plaza (altura del suelo), franjas de agua que brillan y columnas de humo o vapor
const PLAZA = { quito: 264, otavalo: 268, ibarra: 266, yachay: 266, latacunga: 268, pujili: 268, ambato: 268, guaranda: 268, loja: 268, montecristi: 268, guayaquil: 266, zaruma: 266, esmeraldas: 268, urcuqui: 268, ingapirca: 267, tulcan: 267, santodomingo: 266, macas: 267, machala: 268, ayora: 268, baquerizo: 268 };
const BRILLO = { otavalo: [156, 172], cuenca: [232, 268], esmeraldas: [120, 186], santaelena: [112, 176], babahoyo: [228, 266], machala: [146, 158], nuevaloja: [156, 262], coca: [166, 262], tena: [168, 266], puyo: [182, 196], zamora: [200, 262], baquerizo: [134, 178], ayora: [120, 178], guayaquil: [178, 206], montecristi: [124, 138] };
const HUMO = { ambato: [372, 34], riobamba: [79, 160], latacunga: [27, 176], macas: [130, 26], urcuqui: [410, 140], zaruma: [60, 226] };
class Lugar extends Base {
  constructor() { super('lugar'); }
  create({ loc, hora = 12 }) {
    this.iniciar(); this.lugar(loc); const noche = this.noche(hora);
    if (reducir()) return;
    const pr = LOCALIDADES[loc].p, reg = PROVINCIAS[pr].r;
    for (let i = 0; i < 3; i++) { const p = this.add.container(-40 - i * 60, 30 + i * 22, [this.add.rectangle(-3, 0, 5, 1.5, 0x22223b), this.add.rectangle(3, 0, 5, 1.5, 0x22223b)]); this.tweens.add({ targets: p, x: 540, duration: 14000 + i * 3500, repeat: -1, delay: i * 1800 }); this.tweens.add({ targets: p.list, scaleX: 0.5, y: 2, duration: 240, yoyo: true, repeat: -1 }); }
    if (BRILLO[loc]) { const [a, b] = BRILLO[loc]; for (let i = 0; i < 22; i++) { const q = this.add.rectangle(Math.random() * 480, a + Math.random() * (b - a), 3 + Math.random() * 9, 1, 0xffffff, 0); this.tweens.add({ targets: q, alpha: 0.75, x: '+=10', duration: 700 + Math.random() * 900, delay: Math.random() * 2500, yoyo: true, repeat: -1, repeatDelay: Math.random() * 1500 }); } }
    if (HUMO[loc]) { const [x, y] = HUMO[loc]; this.time.addEvent({ delay: 420, loop: true, callback: () => { const c = this.add.circle(x + Math.random() * 4, y, 3, 0xffffff, 0.45); this.tweens.add({ targets: c, x: x + 14 + Math.random() * 16, y: y - 30 - Math.random() * 14, scale: 3, alpha: 0, duration: 2600, onComplete: () => c.destroy() }); } }); }
    if (PLAZA[loc]) { const L = Cine.PASEANTES[reg]; [1, -1].forEach((d, n) => { const k = (loc.length + n) % L.length, a = this.actor('paseo' + reg + k, L[k], d > 0 ? -30 : 510, PLAZA[loc] - n * 3, 1.3, d).pose('andar'); if (noche) a.im.setTint(0x9a98c8); const pasa = () => { a.im.x = a.som.x = d > 0 ? -30 : 510; a.ir(d > 0 ? 510 : -30, 15000 + n * 5000, () => this.luego(2500, pasa)); }; this.luego(600 + n * 6000, pasa); }); }
    const verde = ['napo', 'pastaza', 'sucumbios', 'orellana', 'morona', 'zamora', 'santodomingo'].includes(pr);
    for (let i = 0; i < 14; i++) { const q = this.add.rectangle(Math.random() * 480, Math.random() * 270, 1.5, 1.5, verde ? 0xbff5a0 : 0xfff3d6, 0.55); this.tweens.add({ targets: q, x: '+=' + (30 + Math.random() * 60), y: verde ? '+=30' : '-=26', alpha: 0, duration: 4000 + Math.random() * 4000, repeat: -1 }); }
  }
}
const COLOR_VIAJE = { corta: 0xffe08a, media: 0xffe08a, larga: 0xffb35c, vuelo: 0x9be7ff, lancha: 0xb8ffd9 };
class Mapa extends Base {
  constructor() { super('mapa'); }
  create({ loc, destinos = [], sel = null, visitados = [] }) {
    this.iniciar(); this.add.image(0, 0, tex(this, 'mapa', Arte.mapa)).setOrigin(0);
    const g = this.add.graphics(), P = Arte.PUNTOS, [x0, y0] = P[loc];
    const linea = (a, b, c, w, al) => { g.lineStyle(w, c, al); g.lineBetween(a[0], a[1], b[0], b[1]); };
    destinos.forEach((d) => { linea(P[loc], P[d.id], 0x1a1026, 4, 0.55); linea(P[loc], P[d.id], COLOR_VIAJE[d.tipo], sel === d.id ? 3 : 1.5, 1); });
    for (const [id, [x, y]] of Object.entries(P)) { g.fillStyle(0x1a1026).fillRect(x - 3, y - 3, 6, 6); g.fillStyle(visitados.includes(id) ? 0xffe08a : 0xffffff).fillRect(x - 2, y - 2, 4, 4); }
    // Etiquetas numeradas, separadas entre sí y del punto
    const puestos = [[x0, y0]];
    destinos.forEach((d, i) => {
      const [x, y] = P[d.id]; let mejor = null;
      for (const r of [11, 17, 24]) for (let a = 0; a < 12; a++) { const X = x + Math.cos(a * 0.5236) * r, Y = y + Math.sin(a * 0.5236) * r; if (X < 10 || Y < 10 || X > 470 || Y > 260) continue; const m = Math.min(...puestos.map(([p, q]) => Math.hypot(p - X, q - Y))) - r * 0.35; if (!mejor || m > mejor[0]) mejor = [m, X, Y]; }
      const [, X, Y] = mejor; puestos.push([X, Y]);
      g.lineStyle(1, 0xffffff, 0.8); g.lineBetween(x, y, X, Y); const on = sel === d.id;
      g.fillStyle(0x1a1026).fillRect(X - 9, Y - 8, 18, 16); g.fillStyle(on ? 0xffd166 : 0xf7ecd2).fillRect(X - 8, Y - 7, 16, 14);
      this.add.text(X, Y, String(i + 1), { fontFamily: 'VT323', fontSize: '16px', color: '#1a1026', resolution: 2 }).setOrigin(0.5, 0.5);
      d._xy = [X, Y];
    });
    const m = this.add.rectangle(x0, y0, 9, 9, 0xd7263d).setStrokeStyle(2, 0xffffff);
    if (!reducir()) this.tweens.add({ targets: m, scale: 1.5, duration: 600, yoyo: true, repeat: -1 });
  }
}
// Viaje de lado: el paisaje cambia de la región de origen a la de destino a mitad de camino.
class Viaje extends Base {
  constructor() { super('viaje'); }
  create({ origen, dest, tipo, hora = 12, genero = 'mujer', alTerminar }) {
    this.iniciar(alTerminar); const quieto = reducir(), dur = quieto ? 700 : 4600;
    const rg = (l) => PROVINCIAS[LOCALIDADES[l].p].r, tierra = !['vuelo', 'lancha'].includes(tipo), ra = tipo === 'vuelo' ? 'aire' : tipo === 'lancha' ? 'mar' : rg(origen), rb = tierra ? rg(dest) : ra;
    const capas = [], poner = (reg, alfa) => [0, 1, 2].map((i) => { const k = tex(this, `v-${reg}-${i}`, () => Cine.via(reg, i)), ims = (i ? [0, 960] : [0]).map((x) => this.img(x, 0, k).setOrigin(0).setAlpha(alfa).setDepth(i)); if (i) capas.push([ims, i === 1 ? 26 : 90]); return ims; }).flat();
    const A = poner(ra, 1), B = rb === ra ? null : poner(rb, 0);
    if (B) this.tweens.add({ targets: B, alpha: 1, delay: quieto ? 0 : dur * 0.42, duration: quieto ? 1 : 900, onComplete: () => A.forEach((x) => x.setVisible(false)) });
    let giros = [], sube = null, extra = null;
    if (tierra) {
      this.add.rectangle(0, 218, 480, 52, 0x3a3846).setOrigin(0).setDepth(3); this.add.rectangle(0, 218, 480, 3, 0x8d8a94).setOrigin(0).setDepth(3); this.add.rectangle(0, 264, 480, 6, 0x5f7a3a).setOrigin(0).setDepth(3);
      const rayas = Array.from({ length: 9 }, (_, i) => this.add.rectangle(i * 64, 241, 34, 3, 0xf2c14e).setDepth(3)); capas.push([rayas, 330, 64 * 9, -40]);
      const po = Array.from({ length: 3 }, (_, i) => this.img(i * 210, 222, tex(this, 'poste', Cine.poste)).setOrigin(0.5, 1).setDepth(3)); capas.push([po, 250, 630, -40]);
      const cartel = this.img(quieto ? 420 : 1000, 224, tex(this, 'cartel-' + dest, () => Cine.letrero(corto(dest)))).setOrigin(0.5, 1).setDepth(3); capas.push([[cartel], 250]);
      const col = ['#1f7fb8', '#c1392b', '#2a8f62', '#7a4fa8'][(origen.length + dest.length) % 4], ro = Cine.VESTUARIO[genero];
      const caja = this.img(0, 0, tex(this, `bus-${dest}-${col}-${genero}`, () => Cine.bus(corto(dest), col, ro))).setOrigin(0.5, 0), ru = Cine.RUEDAS.map((x) => this.img(x - 85, 78, tex(this, 'rueda', Cine.rueda))); giros = ru;
      sube = this.add.container(quieto ? 230 : -120, 162, [this.add.ellipse(0, 91, 156, 8, 0x150f28, 0.4), caja, ...ru]).setDepth(5);
      if (!quieto) { this.tweens.add({ targets: caja, y: -1.6, duration: 130, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }); this.tweens.add({ targets: caja, angle: 0.5, duration: 610, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }); this.time.addEvent({ delay: 85, loop: true, callback: () => { this.polvo(sube.x - 58, 250); this.polvo(sube.x + 34, 251); } }); }
      if (hora >= 18 || hora < 7) { this.add.rectangle(0, 0, 480, 270, 0x0b1040, 0.42).setOrigin(0).setDepth(4); const luz = this.add.graphics().setDepth(6); luz.fillStyle(0xfff0b0, 0.22); luz.fillTriangle(76, 60, 230, 40, 230, 96); const l2 = this.add.container(0, 0, [luz]).setDepth(6); extra = () => l2.setPosition(sube.x, 162); }
    } else if (tipo === 'vuelo') {
      sube = this.add.container(quieto ? 240 : -110, 170, [this.img(0, 0, tex(this, 'avion', Cine.avion))]).setDepth(1.5);
      if (!quieto) { this.tweens.add({ targets: sube, y: 122, duration: dur * 0.5, ease: 'Sine.easeInOut' }); this.tweens.add({ targets: sube.list[0], angle: -5, y: 3, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }); this.time.addEvent({ delay: 60, loop: true, callback: () => { const c = this.add.circle(sube.x - 60, sube.y + 14, 2, 0xffffff, 0.6).setDepth(1.4); this.tweens.add({ targets: c, x: c.x - 90, scale: 2, alpha: 0, duration: 800, onComplete: () => c.destroy() }); } }); }
    } else {
      const olas = Array.from({ length: 26 }, (_, i) => this.add.rectangle((i * 83) % 560, 176 + (i * 37) % 90, 10 + (i % 4) * 7, 1.5, 0xffffff, 0.55).setDepth(2)); capas.push([olas, 240, 600, -40]);
      sube = this.add.container(quieto ? 230 : -110, 196, [this.img(0, 0, tex(this, 'lancha', Cine.lancha))]).setDepth(5);
      if (!quieto) { this.tweens.add({ targets: sube.list[0], angle: -4, y: -6, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }); this.time.addEvent({ delay: 60, loop: true, callback: () => { for (const x of [-72, 60]) { const c = this.add.circle(sube.x + x, 226 + Math.random() * 6, 2 + Math.random() * 2, 0xffffff, 0.8).setDepth(6); this.tweens.add({ targets: c, x: c.x - 40 - Math.random() * 30, y: c.y - 8 + Math.random() * 14, alpha: 0, duration: 500, onComplete: () => c.destroy() }); } } }); }
    }
    // Mapa pequeño con el avance
    const g = this.add.graphics().setDepth(40), P = Arte.PUNTOS, mx = 356, my = 8, mk = 0.24, q = ([x, y]) => [mx + x * mk, my + y * mk], a = q(P[origen]), b = q(P[dest]);
    g.fillStyle(0xf7ecd2).fillRect(mx - 2, my - 2, 480 * mk + 4, 270 * mk + 4); this.add.image(mx, my, tex(this, 'mapa', Arte.mapa)).setOrigin(0).setScale(mk).setDepth(41); const v = this.add.graphics().setDepth(42);
    this.add.text(12, 10, `${corto(origen)}  >  ${corto(dest)}`, { ...LETRA, wordWrap: { width: 330 } }).setDepth(40);
    const traza = (t) => { v.clear(); v.lineStyle(2, 0x1a1026).lineBetween(...a, ...b); v.lineStyle(1.5, 0xffe08a).lineBetween(...a, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t); v.fillStyle(0xffffff).fillRect(b[0] - 1.5, b[1] - 1.5, 3, 3); v.fillStyle(0xd7263d).fillCircle(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 2.5); };
    if (quieto) { traza(1); return this.luego(dur, this.fin); }
    this.tweens.add({ targets: sube, x: 218, duration: 1000, ease: 'Quad.easeOut', onComplete: () => this.tweens.add({ targets: sube, x: 250, duration: dur - 2000, ease: 'Sine.easeInOut', onComplete: () => this.tweens.add({ targets: sube, x: 620, duration: 1000, ease: 'Quad.easeIn' }) }) });
    let t = 0; this.tic = (dt) => { t += dt; for (const [ims, vel, largo = 1920 / 2 * ims.length, min = -960] of capas) for (const m of ims) { m.x -= (vel * dt) / 1000; if (ims.length > 1 && m.x <= min) m.x += largo; } for (const m of giros) m.rotation += dt * 0.017; extra?.(); traza(Math.min(1, t / dur)); if (t >= dur) this.fin(); };
  }
}
// Persecución: la persona buscada aparece encapuchada, esquiva y lanza objetos que nunca alcanzan al agente.
class Persecucion extends Base {
  constructor() { super('persecucion'); }
  create({ loc, hora, genero = 'mujer', alTerminar }) {
    this.iniciar(alTerminar); this.lugar(loc); this.suelo(loc); this.add.rectangle(0, 0, 480, 270, 0x0b0820, 0.22).setOrigin(0); this.noche(hora);
    const Y = 256, f = this.actor('fugitivo', Cine.VESTUARIO.fugitivo, reducir() ? 350 : 520, Y, 1.9, -1), a = this.actor('agente-' + genero, Cine.VESTUARIO[genero], reducir() ? 90 : -40, Y + 4, 1.9, 1);
    if (reducir()) { f.pose('lanza'); a.pose('agachado'); this.img(220, 176, tex(this, 'o-cuchillo', () => Cine.objeto('cuchillo'))).setFlipX(true).setDepth(12); this.cartel('¡Fugitivo a la vista!'); return this.luego(1400, this.fin); }
    f.pose('correr').ir(360, 800, () => f.pose('quieto')); this.luego(350, () => this.cartel('¡Fugitivo a la vista!')); a.pose('correr').ir(84, 1000, () => a.pose('quieto'));
    this.luego(800, () => { const e = this.add.text(360, Y - 92, '!', { ...LETRA, fontSize: '30px', color: '#ff6a5a' }).setOrigin(0.5).setDepth(30); this.tweens.add({ targets: e, y: Y - 104, duration: 180, yoyo: true, repeat: 1, onComplete: () => e.destroy() }); });
    const arrojar = (tipo, X, luego) => {
      const o = this.img(f.x() - 24, Y - 46, tex(this, 'o-' + tipo, () => Cine.objeto(tipo))).setDepth(14).setScale(0.75), recto = tipo === 'cuchillo', x0 = o.x, y0 = o.y, w = { t: 0 }; if (recto) o.setFlipX(true);
      this.tweens.add({ targets: w, t: 1, duration: recto ? 520 : 700, onUpdate: () => { o.x = x0 + (X - x0) * w.t; o.y = recto ? y0 - 6 * w.t : y0 - Math.sin(w.t * 3.14) * 54 + (Y - 6 - y0) * w.t; o.rotation -= recto ? 0.42 : 0.22; }, onComplete: () => { o.destroy(); if (!recto) this.trizas(X, Y - 4, tipo); luego?.(); } });
    };
    const lanzar = (t, tipo, esquiva, X = tipo === 'cuchillo' ? -30 : 46, luego) => {
      this.luego(t, () => f.mira(-1).pose('carga')); this.luego(t + 260, () => { f.pose('lanza'); arrojar(tipo, X, luego); }); this.luego(t + 640, () => f.pose('quieto'));
      this.luego(t + 400, () => { if (esquiva) a.pose('salto').salta(46, 560); else a.pose('agachado'); }); this.luego(t + 1000, () => a.pose('quieto'));
    };
    lanzar(1300, 'cuchillo', false);
    this.luego(2300, () => f.mira(1).pose('salto').salta(56, 520).ir(420, 520, () => f.mira(-1).pose('quieto')));
    lanzar(2950, ['maceta', 'caja'][loc.length % 2], true);
    this.luego(3950, () => f.mira(-1).pose('correr').ir(320, 420, () => f.pose('quieto'))); lanzar(4450, 'botella', true, 190, () => this.humo(200, Y, 14));
    this.luego(5500, () => f.mira(1).pose('correr').ir(530, 800)); this.luego(5900, () => a.pose('correr').ir(170, 700, () => a.pose('senala')));
    this.luego(6900, this.fin);
  }
  trizas(x, y, tipo) { const c = { maceta: [0xb5532f, 0xe63950, 0x2f7d42], caja: [0xa9743f, 0x7a4f2a], botella: [0x3f9a70, 0x8fe0b8] }[tipo]; for (let i = 0; i < 12; i++) { const p = this.add.rectangle(x, y, 3, 3, c[i % c.length]).setDepth(15); this.tweens.add({ targets: p, x: x + (Math.random() - 0.5) * 70, y: y - Math.random() * 26 + 8, angle: 300, alpha: 0, duration: 520 + Math.random() * 260, onComplete: () => p.destroy() }); } }
}
// Arresto: con orden, la policía rodea, la persona se rinde y la esposan. Sin orden, no pueden detenerla y huye.
class Arresto extends Base {
  constructor() { super('arresto'); }
  create({ loc, hora, orden, alTerminar }) {
    this.iniciar(alTerminar); this.lugar(loc); this.suelo(loc); this.add.rectangle(0, 0, 480, 270, 0x0b0820, 0.22).setOrigin(0); this.noche(hora); this.luces();
    const V = Cine.VESTUARIO, Y = 256, f = this.actor('fugitivo', V.fugitivo, 240, Y, 1.9, 1), pol = [[118, 1, -50, V.policia1], [182, 1, -120, V.policia2], [304, -1, 610, V.policia3], [368, -1, 530, V.policia1]].map(([x, d, x0, r], i) => Object.assign(this.actor('pol' + (i % 3), r, reducir() ? x : x0, Y + (i % 2 ? 4 : -2), 1.9, d), { x1: x }));
    const T = orden ? '¡Delincuente capturado!' : 'El delincuente ha escapado', col = orden ? '#8ff0a8' : '#ff9a8a';
    if (reducir()) { pol.forEach((q) => q.pose(orden ? 'apunta' : 'quieto')); if (orden) f.pose('esposado', { esposas: 1 }); else f.quitar(); this.cartel(T, 26, col); return this.luego(1500, this.fin); }
    f.pose('quieto'); pol.forEach((q, i) => q.pose('correr').ir(q.x1, 1000 + i * 90, () => q.pose('apunta'))); this.luego(500, () => f.mira(-1)); this.luego(900, () => f.mira(1));
    const voz = this.add.text(240, 26, '¡Alto, policía!', { ...LETRA, fontSize: '26px' }).setOrigin(0.5).setDepth(50).setAlpha(0); this.luego(900, () => voz.setAlpha(1));
    if (orden) {
      this.luego(1700, () => f.pose('rendido')); this.luego(2600, () => { voz.setText('Las manos donde pueda verlas'); pol[1].pose('andar').ir(214, 600, () => pol[1].pose('esposa')); });
      this.luego(3700, () => { f.pose('esposado', { esposas: 1 }); const c = this.add.star(240, Y - 26, 6, 3, 9, 0xffffff).setDepth(30); this.tweens.add({ targets: c, scale: 2.2, alpha: 0, duration: 420 }); [pol[0], pol[2], pol[3]].forEach((q) => q.pose('quieto')); });
      this.luego(4100, () => { voz.destroy(); this.cartel(T, 26, col); }); this.luego(5700, this.fin);
    } else {
      this.luego(1800, () => { voz.setText('¿Y la orden de aprehensión?').setColor('#ffd166'); pol.forEach((q) => q.pose('quieto')); }); this.luego(2300, () => { pol[0].mira(-1); pol[3].mira(1); });
      this.luego(3000, () => { voz.setText('Sin orden no hay arresto'); f.pose('carga'); }); this.luego(3500, () => { f.pose('salto').salta(60, 620); this.humo(240, Y, 26); });
      this.luego(3950, () => { f.mira(1).pose('correr').ir(540, 760, null, 'Quad.easeIn'); f.im.setDepth(13); for (let i = 0; i < 6; i++) this.luego(i * 90, () => this.polvo(f.x() - 10, Y)); }); this.luego(4200, () => { pol[2].pose('salto').salta(12, 300); pol[1].pose('senala'); });
      this.luego(4600, () => { voz.destroy(); this.cartel(T, 26, col); [pol[2], pol[3]].forEach((q) => q.mira(1).pose('senala')); }); this.luego(6200, this.fin);
    }
  }
}
class Captura extends Base {
  constructor() { super('captura'); }
  create({ aspecto = null, exito = true, clave }) {
    this.iniciar(); this.fondo('noche', Arte.escenaCaptura);
    const k = aspecto ? tex(this, 'cap-' + clave, () => Arte.retrato(aspecto, 'sorpresa', '#ffe9a8')) : tex(this, 'cap-silueta', Arte.silueta);
    const im = this.add.image(240, 128, k).setScale(3), m = this.add.rectangle(240, 128, 152, 152).setStrokeStyle(4, exito ? 0xf2b632 : 0x5c5a7a);
    if (exito) {
      const b = this.add.graphics(); const dib = (n) => { b.clear(); b.fillStyle(0x0c0818); for (let i = 0; i < 6; i++) b.fillRect(176 + i * 25, 54, 6, n); }; if (reducir()) return dib(148);
      const o = { n: 0 }; im.setX(-90); m.setAlpha(0);
      this.tweens.add({ targets: im, x: 240, duration: 700, ease: 'Stepped', easeParams: [10], onComplete: () => { m.setAlpha(1); this.tweens.add({ targets: o, n: 148, duration: 600, ease: 'Bounce.easeOut', onUpdate: () => dib(o.n) }); } });
      if (destellos()) for (const [x, c] of [[40, 0xd7263d], [440, 0x3a86ff]]) { const l = this.add.circle(x, 60, 46, c, 0.35); this.tweens.add({ targets: l, alpha: 0.1, duration: 900, yoyo: true, repeat: -1 }); }
    } else if (!reducir()) this.tweens.add({ targets: [im, m], x: 640, delay: 1100, duration: 1500, ease: 'Quad.easeIn' });
  }
}
const ESCENAS = [Portada, Lugar, Mapa, Viaje, Persecucion, Arresto, Captura], IDS = ['portada', 'lugar', 'mapa', 'viaje', 'persecucion', 'arresto', 'captura'];
export function crearJuego(padre, fnReducir, fnDestellos) {
  reducir = fnReducir; destellos = fnDestellos;
  juego = new Phaser.Game({ type: Phaser.CANVAS, width: 960, height: 540, parent: padre, pixelArt: true, backgroundColor: '#120c1f', banner: false, audio: { noAudio: true }, input: { keyboard: false, mouse: false, touch: false }, scale: { mode: Phaser.Scale.NONE }, fps: { target: 30, forceSetTimeOut: false }, scene: ESCENAS });
  juego.canvas.setAttribute('role', 'img');
  return juego;
}
export function mostrar(id, datos = {}, etiqueta = '') {
  const ir = () => { for (const s of IDS) if (s !== id) juego.scene.stop(s); juego.scene.stop(id); juego.scene.start(id, datos); juego.canvas.setAttribute('aria-label', etiqueta); };
  juego.isBooted && juego.scene.isBooted ? ir() : juego.events.once('ready', ir);
}
export const saltar = () => activa?.fin?.();
export const colocar = (el) => { if (juego && juego.canvas.parentElement !== el) el.prepend(juego.canvas); };
export const lienzoJuego = () => juego.canvas;
