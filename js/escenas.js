// Escenas de Phaser: portada, lugar, mapa, viaje, rastro, escondite, arresto y captura.
// Un único lienzo de 960x540 que la interfaz coloca donde haga falta. Las coordenadas de las escenas son de 480x270 (cámara con zoom 2).
import * as Arte from './arte.js';
import * as Cine from './cine.js';
import { animar, efectos } from './vida.js';
import * as Enc from './encuentros.js';
import { memoria, vaciar } from './pincel.js';
import { LOCALIDADES, PROVINCIAS } from '../datos/geografia.js';

/* global Phaser */
// Salud del dibujo: si algo falla, el juego sigue y las imágenes vuelven.
export const salud = { errores: [], latido: 0, reinicios: 0, cuadros: 0 };
const anotar = (donde, e) => { salud.errores.push(`${donde}: ${e?.message || e}`.slice(0, 160)); if (salud.errores.length > 8) salud.errores.shift(); console.warn('Dibujo', donde, e); };
const quitar = (t, k) => { const c = t.get(k)?.getSourceImage?.(); t.remove(k); vaciar(c); };
let juego, reducir = () => false, destellos = () => true, activa = null;
const corto = (l) => LOCALIDADES[l].n.split(' (')[0];
const tex = (s, k, c) => { if (!s.textures.exists(k)) s.textures.addCanvas(k, c()); return k; };
const LETRA = { fontFamily: 'VT323', fontSize: '20px', color: '#fff3d6', backgroundColor: '#1a1026', padding: { x: 8, y: 2 }, resolution: 2 };

class Base extends Phaser.Scene {
  iniciar(alTerminar) { this.cameras.main.setZoom(2).setScroll(-240, -135); activa = this; this.tic = null; this.tics = []; this.hablar = null; this.oscuro = false; let ya = false; this.fin = () => { if (!ya) { ya = true; alTerminar?.(); } }; }
  update(_, dt) { dt = Math.min(dt, 60); this.tic?.(dt); this.tics?.forEach((f) => f(dt)); }
  cada(f) { this.tics.push(f); }
  tex(k, c) { return tex(this, k, c); }
  img(x, y, k) { return this.add.image(x, y, k).setScale(0.5); }                      // ilustraciones pintadas al doble
  fondo(k, c) { return this.img(0, 0, tex(this, k, c)).setOrigin(0); }
  // Guardar solo las últimas localidades pintadas para no llenar la memoria del teléfono
  lugar(loc) {
    const l = (this.registry.get('lugares') || []).filter((x) => x !== loc); l.push(loc);
    while (l.length > 3) { const v = l.shift(); for (const k of this.textures.getTextureKeys()) if (k === 'l-' + v || k.startsWith(`a-p-${v}-`)) quitar(this.textures, k); }
    this.registry.set('lugares', l); return this.fondo('l-' + loc, () => Arte.escena(loc)).setDepth(-1);
  }
  suelo(loc) { if (['babahoyo', 'cuenca', 'nuevaloja', 'coca', 'tena', 'zamora', 'puyo'].includes(loc)) this.img(0, 234, tex(this, 'muelle', Cine.muelle)).setOrigin(0); }
  // La hora tiñe toda la escena: amanecer, tarde y noche con estrellas
  tinte(hora) { return hora >= 19 || hora < 6 ? 0x7c84d2 : hora >= 18 ? 0xf4c8cc : hora >= 17 ? 0xffe4c8 : hora < 8 ? 0xffeadc : 0xffffff; }
  noche(hora, suave = 0) {
    const c = this.tinte(hora); this.oscuro = c === 0x7c84d2; if (c !== 0xffffff) this.add.rectangle(0, 0, 480, 270, this.oscuro && suave ? suave : c).setOrigin(0).setDepth(38).setBlendMode(Phaser.BlendModes.MULTIPLY);
    if (this.oscuro) for (let i = 0; i < 46; i++) { const e = this.add.rectangle(Math.random() * 480, Math.random() ** 1.6 * 78, 1, 1, 0xffffff, 0.85).setDepth(39); if (!reducir() && i % 2) this.tweens.add({ targets: e, alpha: 0.15, duration: 700 + Math.random() * 1600, yoyo: true, repeat: -1 }); }
    return this.oscuro;
  }
  cartel(t, y = 26, color = '#ffd166') { const c = this.add.text(240, y, t, { ...LETRA, fontSize: '26px', color }).setOrigin(0.5).setDepth(50); if (!reducir()) { c.setScale(0.2); this.tweens.add({ targets: c, scale: 1, duration: 260, ease: 'Back.easeOut' }); } return c; }
  // Personaje con fotogramas: actor.pose('correr') lo anima; actor.pose('rendido') lo deja quieto.
  actor(clave, ropa, x, y, k = 1.7, dir = 1) {
    const s = this, im = s.add.image(x, y, '__DEFAULT').setOrigin(0.5, Cine.PIE / Cine.MARCO), som = s.add.ellipse(x, y, 26 * k, 5 * k, 0x150f28, 0.32); let reloj = null;
    const poner = (n, i, extra) => { if (!extra?.cerrados) ult = [n, i, extra]; const p = Cine.POSES[n], q = Array.isArray(p) ? p[i % p.length] : p; im.setTexture(tex(s, `a-${clave}-${n}${i}-${k}${extra ? Object.keys(extra).join('') : ''}`, () => Cine.fotograma({ ...ropa, ...extra }, q, k))).setScale(0.5); };
    let ult = ['quieto', 0, null]; const a = { im, som, x: () => im.x, pestanea() { const [n, i, e] = ult; if (Array.isArray(Cine.POSES[n]) || n === 'quieto') { poner(n, i, { ...e, cerrados: 1 }); s.luego(130, () => { if (im.active) poner(...ult); }); } }, mira(d) { im.setFlipX(d < 0); return a; },
      pose(n, extra, ms) { reloj?.remove(); reloj = null; let i = 0; poner(n, 0, extra); if (Array.isArray(Cine.POSES[n])) reloj = s.time.addEvent({ delay: ms || (n === 'correr' ? 70 : n === 'baila' ? 230 : 150), loop: true, callback: () => poner(n, ++i, extra) }); return a; },
      ir(X, ms, luego, ease = 'Linear') { s.tweens.add({ targets: [im, som], x: X, duration: ms, ease, onComplete: () => luego?.() }); return a; },
      salta(alto = 40, ms = 460) { s.tweens.add({ targets: im, y: y - alto, duration: ms / 2, yoyo: true, ease: 'Quad.easeOut' }); s.tweens.add({ targets: som, scaleX: 0.6, alpha: 0.5, duration: ms / 2, yoyo: true }); return a; },
      quitar() { reloj?.remove(); im.destroy(); som.destroy(); } };
    som.setDepth(9); im.setDepth(10); a.mira(dir); return a;
  }
  ave(t, x, y, X, ms, k = 0.8) { const im = this.img(x, y, this.tex(`v-${t}-1`, () => Cine.ave(t, 1))).setScale(0.5 * k).setFlipX(X < x).setDepth(2.6); let f = 0; const r = this.time.addEvent({ delay: t === 'condor' ? 240 : 100, loop: true, callback: () => { const q = [0, 1, 2, 1][f++ % 4]; im.setTexture(this.tex(`v-${t}-${q}`, () => Cine.ave(t, q))); } }); this.tweens.add({ targets: im, x: X, duration: ms, onComplete: () => { r.remove(); im.destroy(); } }); this.tweens.add({ targets: im, y: y - 14, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }); }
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
class Lugar extends Base {
  constructor() { super('lugar'); }
  create({ loc, hora = 12 }) { this.iniciar(); this.lugar(loc); this.noche(hora); animar(this, loc, reducir()); }
}
// Encuentro: cada testigo tiene su propia ilustración. Respira, parpadea y mueve la boca mientras responde.
class Encuentro extends Base {
  constructor() { super('encuentro'); }
  create({ loc, i, hora = 12 }) {
    this.iniciar(); const id = loc + i, e = Enc.ENCUENTROS[loc][i], [x, y, k, d, base] = e.p, o = Enc.vestir(loc, i), quieta = reducir();
    for (const t of this.textures.getTextureKeys()) if (/^(w|wf|wp)-/.test(t) && t.split('-')[1] !== id) quitar(this.textures, t);
    this.fondo(`w-${id}`, () => Enc.fondo(loc, i)).setDepth(-1); this.loc = loc; this.reg = PROVINCIAS[LOCALIDADES[loc].p].r;
    if (!Enc.INTERIOR[id]) this.noche(hora, 0xb0b2ea); else if (this.tinte(hora) === 0x7c84d2) this.add.rectangle(0, 0, 480, 270, 0xf4dcc8).setOrigin(0).setDepth(38).setBlendMode(Phaser.BlendModes.MULTIPLY);
    this.add.ellipse(x, y, 30 * k, 4.6 * k, 0x150f28, 0.3).setDepth(9);
    const im = this.add.image(x, y, '__DEFAULT').setOrigin(0.5, Cine.PIE / Cine.MARCO).setDepth(10).setFlipX(d < 0).setScale(0.5); let paso = 0, habla = 0, cierra = 0, boca = 0;
    const libre = ['respira', 'charla', 'saluda', 'senala', 'muestra'].includes(base), P = Cine.POSES;
    const poner = () => { const n = habla > 0 && base === 'sentado' ? 'sentadoCharla' : habla > 0 && libre ? 'charla' : base, l = [].concat(P[n]), f = paso % l.length, x2 = { ...(boca && { habla: 1 }), ...(cierra > 0 && { cerrados: 1 }) }; im.setTexture(this.tex(`wp-${id}-${n}${f}${Object.keys(x2).join('')}`, () => Cine.fotograma({ ...o, ...x2 }, l[f], k))).setScale(0.5); };
    this.hablar = (ms) => { if (!quieta) habla = ms; }; poner(); if (e.a) this.fondo(`wf-${id}`, () => Enc.frente(loc, i)).setDepth(12);
    if (quieta) return;
    this.time.addEvent({ delay: 140, loop: true, callback: () => { habla -= 140; cierra -= 140; if (Math.random() < 0.035) cierra = 150; boca = habla > 0 && Math.random() < 0.6 ? 1 : 0; reloj++; if (reloj % (base === 'baila' ? 2 : habla > 0 ? 4 : 5) === 0) paso++; poner(); } }); let reloj = 0;
    efectos(this, e.v);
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
// Viaje de lado: sale de la terminal, cruza dos regiones con tráfico y clima, y entra en la ciudad de destino.
const PASO = { sierra: ['tienda', 'eucaliptos', 'frutas'], costa: ['frutas', 'ceibo', 'tienda'], amazonia: ['cascada', 'chozas', 'frutas'] };
const TRAFICO = { sierra: ['camioneta', 'auto', 'taxi'], costa: ['tricimoto', 'camioneta', 'celeste'], amazonia: ['camioneta', 'moto', 'auto'] };
class Viaje extends Base {
  constructor() { super('viaje'); }
  create({ origen, dest, tipo, hora = 12, horas = 4, genero = 'mujer', alTerminar }) {
    this.iniciar(alTerminar); const quieto = reducir(), dur = 6800, llega = dur - 2300, tierra = !['vuelo', 'lancha'].includes(tipo);
    for (const k of this.textures.getTextureKeys()) if (/^(bus-(?!coca|rastro)|term-|cartel-|a-reo-|diario-)/.test(k)) quitar(this.textures, k);
    const rg = (l) => PROVINCIAS[LOCALIDADES[l].p].r, isla = rg(dest) === 'galapagos' || rg(origen) === 'galapagos', ra = tierra ? rg(origen) : tipo === 'lancha' ? 'mar' : rg(origen) === 'galapagos' ? 'isla' : 'aire', rb = tierra ? rg(dest) : tipo === 'lancha' ? 'mar' : rg(dest) === 'galapagos' ? 'isla' : 'aire';
    for (const k of this.textures.getTextureKeys()) { const m = /^v-(sierra|costa|amazonia|mar|aire|isla)-\d$/.exec(k); if (m && m[1] !== ra && m[1] !== rb) quitar(this.textures, k); }
    const capas = [], poner = (reg, alfa) => [0, 1, 2].map((i) => { const k = this.tex(`v-${reg}-${i}`, () => Cine.via(reg, i)), ims = (i ? [0, 960] : [0]).map((x) => this.img(x, 0, k).setOrigin(0).setAlpha(alfa).setDepth(i)); if (i) capas.push([ims, i === 1 ? 26 : 105]); return ims; }).flat();
    const A = poner(ra, 1), B = rb === ra ? null : poner(rb, 0), final = [];
    if (B) this.tweens.add({ targets: B, alpha: 1, delay: quieto ? 0 : 2300, duration: quieto ? 1 : 900, onComplete: () => A.forEach((x) => x.setVisible(false)) });
    // Ciudad de destino, que aparece al llegar
    const llegada = () => { final.push(this.lugar(dest).setDepth(7).setAlpha(0)); if (tierra) final.push(this.img(0, 234, this.tex('calle', Cine.calle)).setOrigin(0).setDepth(26).setAlpha(0)); };
    const pasan = (k, tarda, v, y = 220, prof = 3, x = 640) => this.luego(tarda, () => { const im = this.img(x, y, this.tex('paso-' + k, () => Cine.paso[k]())).setOrigin(0.5, 1).setDepth(prof - 0.5); capas.push([[im], v]); });
    let giros = [], nave = null, extra = null, ritmo = (t) => Math.min(1, Math.max(0, (t - 700) / 900));
    if (tierra) {
      this.add.rectangle(0, 218, 480, 52, 0x3a3846).setOrigin(0).setDepth(3); this.add.rectangle(0, 218, 480, 3, 0xa9a3a0).setOrigin(0).setDepth(3); this.add.rectangle(0, 221, 480, 1.5, 0xf4f1ea, 0.7).setOrigin(0).setDepth(3); this.add.rectangle(0, 263, 480, 7, 0x5f7a3a).setOrigin(0).setDepth(6);
      const matas = Array.from({ length: 16 }, (_, i) => this.add.ellipse(i * 40, 265 + (i % 3) * 2, 16 + (i % 4) * 5, 8, [0x3f6a30, 0x558a3e, 0x74a74b][i % 3]).setDepth(6.5)); capas.push([matas, 430, 640, -60]);
      const rayas = Array.from({ length: 9 }, (_, i) => this.add.rectangle(i * 64, 241, 34, 3, 0xf2c14e).setDepth(3)); capas.push([rayas, 330, 64 * 9, -40]);
      const po = Array.from({ length: 3 }, (_, i) => this.img(i * 210 + 330, 222, this.tex('poste', Cine.poste)).setOrigin(0.5, 1).setDepth(2.8)); capas.push([po, 250, 630, -40]);
      const PA = PASO[ra] || PASO.sierra, PB = PASO[rb] || PASO.sierra;
      if (!quieto) { const t0 = this.img(150, 222, this.tex('term-' + origen, () => Cine.paso.terminal(corto(origen)))).setOrigin(0.5, 1).setDepth(2.9); capas.push([[t0], 250]); pasan(PA[0], 900, 250); pasan(PB[1], 2700, 220); pasan(PB[2], 3300, 250); }
      const cartel = this.img(quieto ? 420 : 1240, 224, this.tex('cartel-' + dest, () => Cine.letrero(corto(dest)))).setOrigin(0.5, 1).setDepth(3); capas.push([[cartel], 250]);
      const col = ['#1f7fb8', '#c1392b', '#2a8f62', '#7a4fa8'][(origen.length + dest.length) % 4], ro = Cine.VESTUARIO[genero];
      const caja = this.img(0, 0, this.tex(`bus-${dest}-${col}-${genero}`, () => Cine.bus(corto(dest), col, ro))).setOrigin(0.5, 0); giros = Cine.RUEDAS.map((x) => this.img(x - 85, 78, this.tex('rueda', Cine.rueda)));
      nave = this.add.container(quieto ? 230 : 190, 162, [this.add.ellipse(0, 91, 156, 8, 0x150f28, 0.4), caja, ...giros]).setDepth(5);
      if (!quieto) {
        this.tweens.add({ targets: caja, y: -1.6, duration: 130, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }); this.tweens.add({ targets: caja, angle: 0.6, duration: 610, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        this.time.addEvent({ delay: 85, loop: true, callback: () => { if (nave.scale === 1 && ritmo(t) > 0.2) { this.polvo(nave.x - 58, 250); this.polvo(nave.x + 34, 251); } } });
        // Tráfico: unos vienen de frente, otros adelantan
        const T = TRAFICO[ra] || TRAFICO.sierra, U = TRAFICO[rb] || TRAFICO.sierra; [[1300, T[0], -1], [2500, T[1], 1], [3500, U[2], -1], [4100, U[0], -1]].forEach(([m, c, d]) => this.luego(m, () => { const im = this.img(d < 0 ? 560 : -60, d < 0 ? 234 : 262, this.tex('c-' + c, () => Cine.carro[c]())).setOrigin(0.5, 0.95).setScale(d < 0 ? 0.42 : 0.56).setFlipX(d < 0).setDepth(d < 0 ? 4 : 6.2); this.tweens.add({ targets: im, y: im.y - 0.8, duration: 90, yoyo: true, repeat: -1 }); this.tweens.add({ targets: im, x: d < 0 ? -80 : 560, duration: d < 0 ? 1100 : 2200, onComplete: () => im.destroy() }); }));
      }
    } else if (tipo === 'vuelo') {
      const pista = [this.add.rectangle(0, 226, 960, 60, 0x4a4856).setOrigin(0).setDepth(3), this.add.rectangle(0, 226, 960, 2, 0xf4f1ea).setOrigin(0).setDepth(3), ...Array.from({ length: 12 }, (_, i) => this.add.rectangle(i * 80, 248, 44, 4, 0xf4f1ea).setDepth(3))], torre = this.img(150, 228, this.tex('paso-aeropuerto', Cine.paso.aeropuerto)).setOrigin(0.5, 1).setDepth(2.9), sombraA = this.add.ellipse(0, 250, 130, 8, 0x150f28, 0.4).setDepth(3.2);
      nave = this.add.container(quieto ? 240 : 110, quieto ? 130 : 226, [this.img(0, 0, this.tex('avion', Cine.avion))]).setDepth(4);
      if (quieto) { [...pista, torre, sombraA].forEach((o) => o.setVisible(false)); } else {
        capas.push([[torre], 210]); capas.push([pista.slice(2), 420, 960, -60]); this.tweens.add({ targets: nave, x: 240, duration: 1900, ease: 'Sine.easeIn' }); this.cada(() => sombraA.setPosition(nave.x, 252).setAlpha(Math.max(0, 0.4 - (226 - nave.y) / 160)));
        this.luego(1700, () => { this.tweens.add({ targets: nave.list[0], angle: -13, duration: 500, ease: 'Sine.easeInOut', yoyo: true, hold: 1100 }); this.tweens.add({ targets: nave, y: 112, duration: 1900, ease: 'Sine.easeInOut' }); this.tweens.add({ targets: [...pista, torre], y: '+=130', duration: 1700, ease: 'Sine.easeIn' }); });
        this.time.addEvent({ delay: 60, loop: true, callback: () => { if (nave.y > 200 || !nave.visible) return; const c = this.add.circle(nave.x - 60 * nave.scale, nave.y + 14 * nave.scale, 2, 0xffffff, 0.6).setDepth(3.9); this.tweens.add({ targets: c, x: c.x - 90, scale: 2, alpha: 0, duration: 800, onComplete: () => c.destroy() }); } });
        // Una nube cruza por delante del avión
        const nb = this.img(620, 128, this.tex('nube-1', () => Cine.nubecita(1))).setScale(1.1).setDepth(6).setAlpha(0.9); this.tweens.add({ targets: nb, x: -200, delay: 2500, duration: 1900 });
      }
    } else {
      const olas = Array.from({ length: 34 }, (_, i) => this.add.rectangle((i * 83) % 560, 172 + (i * 37) % 94, 8 + ((i * 37) % 94) / 5, 1.5, 0xffffff, 0.6).setDepth(2)); capas.push([olas, 240, 600, -40]);
      nave = this.add.container(quieto ? 230 : -110, 196, [this.img(0, 0, this.tex('lancha', Cine.lancha))]).setDepth(5);
      if (!quieto) {
        this.tweens.add({ targets: nave, x: 220, duration: 1500, ease: 'Quad.easeOut' }); this.tweens.add({ targets: nave.list[0], angle: -4, y: -6, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        this.time.addEvent({ delay: 60, loop: true, callback: () => { for (const x of [-72, 60]) { const c = this.add.circle(nave.x + x * nave.scale, nave.y + 32 * nave.scale + Math.random() * 6, (2 + Math.random() * 2) * nave.scale, 0xffffff, 0.8).setDepth(nave.depth + 0.5); this.tweens.add({ targets: c, x: c.x - 40 - Math.random() * 30, y: c.y - 8 + Math.random() * 14, alpha: 0, duration: 500, onComplete: () => c.destroy() }); } } });
        // Delfines que acompañan
        [1700, 2050, 2900, 3250].forEach((m, i) => this.luego(m, () => { const im = this.img(0, 0, this.tex('b-delfingris', Cine.bicho.delfingris)).setScale(0.42).setDepth(i % 2 ? 5.6 : 4.5), w = { t: 0 }, X = 330 - i * 34, Y = i % 2 ? 252 : 206; this.tweens.add({ targets: w, t: 1, duration: 1000, onUpdate: () => im.setPosition(X + w.t * 70, Y - Math.sin(w.t * 3.14) * 34).setAngle((w.t - 0.5) * 80).setAlpha(Math.min(1, Math.sin(w.t * 3.14) * 4)), onComplete: () => im.destroy() }); }));
        for (let i = 0; i < 3; i++) this.ave('gaviota', 520 + i * 90, 60 + i * 22, -60, 7000);
      }
    }
    // Clima y aves de cada región
    if (tierra && !quieto) {
      const clima = (reg, m) => this.luego(m, () => {
        if (reg === 'amazonia') for (let i = 0; i < 60; i++) { const q = this.add.rectangle(Math.random() * 560, -12, 0.9, 11, 0xeaf4f4, 0.5).setAngle(16).setDepth(6.8); this.tweens.add({ targets: q, y: 280, x: '-=80', duration: 420 + Math.random() * 240, delay: Math.random() * 500, repeat: 4, onComplete: () => q.destroy() }); }
        else if (reg === 'sierra') for (let i = 0; i < 5; i++) { const q = this.add.ellipse(620 + i * 130, 190 + (i % 3) * 14, 320, 34, 0xf4f8fa, 0.3).setDepth(i % 2 ? 6.6 : 2.7); this.tweens.add({ targets: q, x: -240, duration: 3200 + i * 260, onComplete: () => q.destroy() }); }
      }); clima(ra, 1300); if (rb !== ra) clima(rb, 3000);
      const AV = { sierra: ['condor', 0.9], costa: ['garza', 0.6], amazonia: ['guacamayo', 0.8] }; this.ave(AV[ra]?.[0] || 'gaviota', 520, 70, -60, 5200); this.luego(2600, () => { for (let i = 0; i < 3; i++) this.ave(AV[rb]?.[0] || 'gaviota', 520 + i * 34, 52 + i * 14, -60, 4200); });
    }
    // Luz: el día avanza durante el viaje
    const c0 = Phaser.Display.Color.ValueToColor(this.tinte(hora)), c1 = Phaser.Display.Color.ValueToColor(this.tinte((hora + horas) % 24)), luz = this.add.rectangle(0, 0, 480, 270, c0.color).setOrigin(0).setDepth(38).setBlendMode(Phaser.BlendModes.MULTIPLY), oscuro = (h) => { h %= 24; return h >= 18 || h < 6; };
    const tinta = (k) => { const c = Phaser.Display.Color.Interpolate.ColorWithColor(c0, c1, 100, k * 100); luz.setFillStyle(Phaser.Display.Color.GetColor(c.r, c.g, c.b)); }; if (quieto) tinta(1);
    if (tierra && (oscuro(hora) || oscuro(hora + horas))) { const g = this.add.graphics().setDepth(39); for (let i = 0; i < 5; i++) { g.fillStyle(0xfff0b0, 0.09); g.fillTriangle(76, 60, 120 + i * 30, 56 - i * 3, 120 + i * 30, 72 + i * 6); } extra = () => g.setPosition(nave.x, 162).setAlpha(nave.scale === 1 ? 1 : 0); }
    // Mapa pequeño con el avance
    const g = this.add.graphics().setDepth(45), P = Arte.PUNTOS, mx = 356, my = 8, mk = 0.24, q = ([x, y]) => [mx + x * mk, my + y * mk], a = q(P[origen]), b = q(P[dest]);
    g.fillStyle(0xf7ecd2).fillRect(mx - 2, my - 2, 480 * mk + 4, 270 * mk + 4); this.add.image(mx, my, this.tex('mapa', Arte.mapa)).setOrigin(0).setScale(mk).setDepth(46); const v = this.add.graphics().setDepth(47);
    const rot = this.add.text(12, 10, `${corto(origen)}  >  ${corto(dest)}`, { ...LETRA, wordWrap: { width: 330 } }).setDepth(45);
    const traza = (z) => { v.clear(); v.lineStyle(2, 0x1a1026).lineBetween(...a, ...b); v.lineStyle(1.5, 0xffe08a).lineBetween(...a, a[0] + (b[0] - a[0]) * z, a[1] + (b[1] - a[1]) * z); v.fillStyle(0xffffff).fillRect(b[0] - 1.5, b[1] - 1.5, 3, 3); v.fillStyle(0xd7263d).fillCircle(a[0] + (b[0] - a[0]) * z, a[1] + (b[1] - a[1]) * z, 2.5); };
    if (quieto) { traza(1); return this.luego(700, this.fin); }
    // Llegada
    this.luego(llega - 500, () => this.tweens.add({ targets: nave, x: tipo === 'vuelo' ? 640 : 620, y: tipo === 'vuelo' ? 60 : nave.y, duration: 700, ease: 'Quad.easeIn' }));
    llegada(); this.luego(llega - 120, () => { this.tweens.add({ targets: final, alpha: 1, duration: 420 }); });
    this.luego(llega + 380, () => {
      ritmo = () => 0; rot.setText(`Llegada a ${corto(dest)}`).setColor('#ffd166'); const ks = tierra ? 0.52 : tipo === 'vuelo' ? 0.42 : 0.5; this.tweens.killTweensOf(nave); nave.setScale(ks).setDepth(tierra ? 30 : 9); animar(this, dest, true);
      if (tierra) { nave.setPosition(-60, 216); this.tweens.add({ targets: nave, x: 250, duration: 1500, ease: 'Quad.easeOut', onUpdate: () => giros.forEach((r) => { r.rotation += 0.12; }), onComplete: () => { this.humo(200, 262, 5); } }); }
      else if (tipo === 'vuelo') { nave.setPosition(-60, 34).setAngle(6); this.tweens.add({ targets: nave, x: 420, y: 104, duration: 1900 }); }
      else { nave.setPosition(-50, 142); this.tweens.add({ targets: nave, x: 220, duration: 1700, ease: 'Quad.easeOut' }); }
    });
    let t = 0; this.tic = (dt) => { t += dt; const z = ritmo(t); for (const [ims, vel, largo = 960 * ims.length, min = -960] of capas) for (const m of ims) { m.x -= (vel * z * dt) / 1000; if (ims.length > 1 && m.x <= min) m.x += largo; } if (nave.scale === 1) for (const m of giros) m.rotation += dt * 0.017 * z; extra?.(); const k = Math.min(1, t / llega); traza(k); tinta(k); if (t >= dur) this.fin(); };
  }
}
// Rastro: al acertar la ciudad, a veces se ve que la persona buscada pasó por aquí.
class Rastro extends Base {
  constructor() { super('rastro'); }
  create({ loc, hora, tipo, alTerminar }) {
    this.iniciar(alTerminar); this.lugar(loc); this.noche(hora); animar(this, loc, true); const Y = 262, F = Cine.VESTUARIO.fugitivo, fijo = reducir(); this.cameras.main.setZoom(2);
    const velo = this.add.rectangle(0, 0, 480, 270, 0x0b0820, 0.25).setOrigin(0).setDepth(37), T = { sombra: 'Una sombra cruza los tejados', moto: '¡Alguien huye en moto!', tarjeta: 'Una tarjeta negra, aún tibia', huellas: 'Huellas frescas', vecino: '«¡Por ahí se fue alguien con capucha!»', bus: '¿Vio quién se bajó corriendo?' }[tipo]; velo.setVisible(true);
    const fin = (ms) => this.luego(ms, this.fin), rotulo = (ms) => this.luego(ms, () => this.cartel(T));
    if (fijo) { if (tipo === 'tarjeta') this.img(240, 150, this.tex('tarjeta', Cine.cosa.tarjeta)).setScale(1.6).setDepth(42); else if (tipo === 'huellas') for (let i = 0; i < 9; i++) this.img(90 + i * 34, 256 - (i % 2) * 6, this.tex('huella', Cine.cosa.huella)).setDepth(42); else this.actor('fugitivo', F, 400, Y, 1.6).pose('correr').im.setDepth(36); this.cartel(T); return fin(1300); }
    if (tipo === 'sombra') {
      const a = this.actor('fugitivo', F, 520, 186, 1.05, -1).pose('correr'); a.im.setDepth(36).setTint(0x2a2248); a.som.setVisible(false); this.tweens.add({ targets: a.im, x: 330, duration: 900, onComplete: () => { a.pose('salto'); this.tweens.add({ targets: a.im, y: 150, duration: 260, yoyo: true, ease: 'Quad.easeOut' }); this.tweens.add({ targets: a.im, x: 230, duration: 520, onComplete: () => { a.pose('correr'); this.tweens.add({ targets: a.im, x: 100, duration: 700, onComplete: () => { a.pose('quieto').mira(1); this.luego(420, () => { this.humo(100, 184, 16, 0x3a2f5a); a.quitar(); }); } }); } }); } }); rotulo(900); fin(4100);
    } else if (tipo === 'moto') {
      const a = this.actor('fugitivo', F, 60, Y, 1.5).pose('sigilo'), m = this.img(170, Y + 4, this.tex('moto-negra', () => Cine.carro.moto({ ...F, moto: '#5a2a7a' }))).setOrigin(0.5, 0.94).setScale(0.75).setDepth(30).setVisible(false); a.im.setDepth(29); a.ir(150, 1000, () => { a.quitar(); m.setVisible(true); this.tweens.add({ targets: m, angle: -9, duration: 220, yoyo: true }); this.time.addEvent({ delay: 45, repeat: 34, callback: () => this.humo(m.x - 26, Y + 2, 1, 0xcfc8d8) }); this.luego(500, () => this.tweens.add({ targets: m, x: 580, duration: 1200, ease: 'Quad.easeIn' })); }); rotulo(1300); fin(3900);
    } else if (tipo === 'tarjeta') {
      const a = this.actor('fugitivo', F, 260, Y, 1.5).pose('correr'); a.im.setDepth(29); a.ir(560, 1100); const c = this.img(250, 190, this.tex('tarjeta', Cine.cosa.tarjeta)).setScale(0.3).setDepth(42), w = { t: 0 };
      this.tweens.add({ targets: w, t: 1, duration: 1300, onUpdate: () => { c.setPosition(250 + Math.sin(w.t * 11) * 22 * (1 - w.t), 190 + w.t * 66).setAngle(w.t * 540); c.scaleX = 0.3 * Math.abs(Math.cos(w.t * 9)) + 0.03; }, onComplete: () => { c.setAngle(80); c.scaleX = 0.3; this.luego(350, () => { this.tweens.add({ targets: c, x: 240, y: 152, scale: 1.7, angle: 0, duration: 520, ease: 'Back.easeOut' }); this.luego(620, () => { const b = this.add.rectangle(190, 152, 10, 130, 0xffffff, 0.35).setAngle(18).setDepth(43); this.tweens.add({ targets: b, x: 292, alpha: 0, duration: 620, onComplete: () => b.destroy() }); }); }); } }); rotulo(1900); fin(4300);
    } else if (tipo === 'huellas') {
      for (let i = 0; i < 12; i++) this.luego(250 + i * 170, () => { const h = this.img(70 + i * 32, 258 - (i % 2) * 7, this.tex('huella', Cine.cosa.huella)).setScale(0.75).setDepth(36); this.tweens.add({ targets: h, scale: 0.55, duration: 160 }); }); const l = this.add.container(60, 246, [this.add.circle(0, 0, 25, 0xbfeaff, 0.22).setStrokeStyle(3.5, 0xf2c14e), this.add.rectangle(27, 27, 28, 6, 0x8a5a36).setAngle(45)]).setDepth(43); this.tweens.add({ targets: l, x: 420, duration: 2500, ease: 'Sine.easeInOut' }); this.luego(2700, () => { const a = this.actor('fugitivo', F, 462, Y, 1.5, -1).pose('quieto'); a.im.setDepth(36); this.luego(420, () => { a.mira(1).pose('correr').ir(560, 420); this.polvo(456, Y); }); }); rotulo(1500); fin(4300);
    } else if (tipo === 'vecino') {
      const L = Cine.PASEANTES[PROVINCIAS[LOCALIDADES[loc].p].r], f = this.actor('fugitivo', F, 250, Y, 1.5).pose('sigilo'), v = this.actor('vecino' + loc, L[loc.length % L.length], -30, Y, 1.7).pose('andar'); f.im.setDepth(28); v.im.setDepth(30); v.ir(140, 1100, () => { v.pose('senala'); f.pose('correr').ir(560, 900); const e = this.add.text(140, Y - 86, '!', { ...LETRA, fontSize: '28px', color: '#ff6a5a' }).setOrigin(0.5).setDepth(43); this.tweens.add({ targets: e, y: Y - 98, duration: 170, yoyo: true, repeat: 2, onComplete: () => e.destroy() }); this.luego(700, () => v.pose('charla')); }); rotulo(1500); fin(4300);
    } else {
      const b = this.add.container(-60, 212, [this.img(0, 0, this.tex('bus-rastro', () => Cine.bus('Especial', '#5a4a8a'))).setOrigin(0.5, 0), ...Cine.RUEDAS.map((x) => this.img(x - 85, 78, this.tex('rueda', Cine.rueda)))]).setScale(0.56).setDepth(27); this.tweens.add({ targets: b, x: 220, duration: 1100, ease: 'Quad.easeOut', onUpdate: () => b.list.slice(1).forEach((r) => { r.rotation += 0.2; }), onComplete: () => { const a = this.actor('fugitivo', F, 250, Y + 3, 1.4).pose('salto'); a.im.setDepth(29); a.salta(14, 300); this.luego(320, () => { a.pose('quieto').mira(-1); this.luego(450, () => a.mira(1).pose('correr').ir(560, 1000)); }); this.luego(1400, () => this.tweens.add({ targets: b, x: 620, duration: 1300, ease: 'Quad.easeIn', onUpdate: () => b.list.slice(1).forEach((r) => { r.rotation += 0.2; }) })); } }); rotulo(1700); fin(4400);
    }
  }
}
// Escondite: en la última ciudad la persona buscada se escurre de un lugar a otro mientras el agente la busca.
class Escondite extends Base {
  constructor() { super('escondite'); }
  create({ loc, hora, genero = 'mujer', alTerminar }) {
    this.iniciar(alTerminar); this.lugar(loc); this.suelo(loc); this.noche(hora); this.add.rectangle(0, 0, 480, 270, 0x7a80b8).setOrigin(0).setDepth(37).setBlendMode(Phaser.BlendModes.MULTIPLY);
    const Y = 260, reg = PROVINCIAS[LOCALIDADES[loc].p].r, cosa = (k, x, e = 0.72) => this.img(x, Y + 5, this.tex('cosa-' + k, () => Cine.cosa[k]())).setOrigin(0.5, 0.97).setScale(e).setDepth(20);
    const cj = cosa('cajas', 300), ba = cosa('barril', 205, 0.78), pu = cosa('puesto', 420, 0.62), pl = cosa('planta', 92, 0.75), f = this.actor('fugitivo', Cine.VESTUARIO.fugitivo, reducir() ? 326 : 540, Y, 1.6, -1), a = this.actor('agente-' + genero, Cine.VESTUARIO[genero], reducir() ? 150 : -40, Y + 7, 1.75, 1); f.im.setDepth(15); f.som.setDepth(14); a.im.setDepth(26); a.som.setDepth(25);
    if (reducir()) { f.pose('agachado'); a.pose('busca'); this.cartel('Alguien se esconde aquí'); return this.luego(1400, this.fin); }
    // Linterna del agente
    const luz = this.add.graphics().setDepth(39), L = { dir: 1, ab: 0, y: 0 }; this.cada(() => { luz.clear(); if (!L.ab) return; const x0 = a.x() + 20 * L.dir, y0 = Y - 33; for (let i = 0; i < 6; i++) { luz.fillStyle(0xfff0b0, 0.05 * L.ab); const n = 60 + i * 22; luz.fillTriangle(x0, y0, x0 + n * L.dir, y0 - 14 - i * 4 + L.y, x0 + n * L.dir, y0 + 16 + i * 5 + L.y); } });
    const ojos = (x, y, ms) => { const g = [-3, 3].map((d) => this.add.rectangle(x + d, y, 3.4, 2, 0xffe9a8).setDepth(40)); this.tweens.add({ targets: g, scaleY: 0.1, duration: 90, yoyo: true, delay: ms * 0.45 }); this.luego(ms, () => g.forEach((q) => q.destroy())); };
    const duda = (x, t = '?', c = '#ffd166') => { const e = this.add.text(x, Y - 88, t, { ...LETRA, fontSize: '28px', color: c }).setOrigin(0.5).setDepth(43); this.tweens.add({ targets: e, y: Y - 98, duration: 200, yoyo: true, repeat: 1, onComplete: () => e.destroy() }); };
    const tiembla = (o) => this.tweens.add({ targets: o, angle: 3, duration: 60, yoyo: true, repeat: 3, onComplete: () => o.setAngle(0) });
    // 1. Llega corriendo y se mete tras las cajas
    f.pose('correr').ir(306, 1000, () => { f.pose('agachado'); tiembla(cj); this.polvo(300, Y); });
    this.luego(500, () => { this.rot = this.cartel('Alguien se esconde en la ciudad'); });
    // 2. Entra el agente con la linterna
    this.luego(900, () => a.pose('andar').ir(118, 1300, () => { a.pose('linterna'); this.tweens.add({ targets: L, ab: 1, duration: 200 }); this.tweens.add({ targets: L, y: 14, duration: 600, yoyo: true, repeat: 1, ease: 'Sine.easeInOut' }); }));
    // 3. Asoma la cabeza, se agacha y pasa en puntillas al puesto
    this.luego(2300, () => { f.pose('quieto').mira(-1); f.im.y = Y + 2; this.luego(650, () => { f.pose('agachado'); }); });
    this.luego(3100, () => { a.pose('busca'); duda(a.x()); L.ab = 0; a.mira(-1); L.dir = -1; f.mira(1).pose('sigilo', null, 170).ir(398, 1100, () => { f.pose('agachado'); ojos(404, Y - 50, 1500); }); });
    // 4. El agente revisa las cajas: solo sale un gato
    this.luego(3700, () => { a.mira(1).pose('andar').ir(232, 1000, () => { a.pose('linterna'); L.dir = 1; L.ab = 1; tiembla(cj); }); });
    this.luego(4950, () => { const g = this.img(300, Y - 30, this.tex('b-gato', Cine.bicho.gato)).setOrigin(0.5, 0.92).setScale(0.7).setDepth(27).setFlipX(true), w = { t: 0 }; duda(a.x(), '!', '#ff6a5a'); a.pose('salto').salta(12, 260); this.luego(300, () => a.pose('busca')); this.tweens.add({ targets: w, t: 1, duration: 1100, onUpdate: () => g.setPosition(300 - w.t * 340, Y - 30 + Math.min(1, w.t * 2.4) * 34 - Math.abs(Math.sin(w.t * 14)) * 9), onComplete: () => g.destroy() }); });
    // 5. La persona trepa al puesto y salta hacia los tejados
    this.luego(5900, () => { L.ab = 0; f.im.setDepth(24); f.som.setVisible(false); f.mira(1).pose('salto'); tiembla(pu); this.tweens.add({ targets: f.im, x: 424, y: Y - 118, duration: 420, ease: 'Quad.easeOut', onComplete: () => { f.mira(-1).pose('saluda'); a.pose('senala'); duda(a.x(), '!', '#ff6a5a'); } }); });
    this.luego(6950, () => { f.mira(1).pose('salto'); this.humo(424, Y - 116, 14, 0xb8b0c8); this.tweens.add({ targets: f.im, x: 540, y: Y - 180, duration: 520, ease: 'Quad.easeOut' }); });
    this.luego(7300, () => { this.rot?.destroy(); this.cartel('Sigue en la ciudad. ¡Rodéenla!'); a.pose('charla'); }); this.luego(8700, this.fin);
  }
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
// Captura: la policía le quita la capucha, la sube al patrullero y la noticia sale en primera plana.
class Captura extends Base {
  constructor() { super('captura'); }
  create({ aspecto = null, clave, alias = '', pieza = '', fecha = '', ciudad = '' }) {
    this.iniciar(); this.fondo('noche', Arte.escenaCaptura).setDepth(-1);
    const hoja = () => this.img(240, 135, this.tex('diario-' + (clave || 'nadie') + fecha, () => Cine.periodico(aspecto ? { retrato: Arte.retrato(aspecto, 'sorpresa', '#d9cba8'), titular: `CAPTURAN A ${alias.toUpperCase()}`, bajada: `La policía detuvo en ${ciudad} a la persona que se llevó una pieza del Meridiano. Recuperan: ${pieza.toLowerCase()}.`, fecha } : { retrato: Arte.silueta(), titular: '¿QUIÉN FUE?', bajada: 'La persona buscada cruzó la frontera sin dejar un solo nombre. La agencia mantiene abierto el expediente y pide ayuda a la ciudadanía.', fecha }))).setDepth(30);
    if (reducir()) return hoja().setScale(0.56);
    const prensa = (m) => this.luego(m, () => { const v = this.add.rectangle(0, 0, 480, 270, 0x0b0820, 0).setOrigin(0).setDepth(29); this.tweens.add({ targets: v, alpha: 0.7, duration: 500 }); const p = hoja().setScale(0.02); this.tweens.add({ targets: p, scale: 0.56, angle: 1078, duration: 950, ease: 'Quad.easeOut' }); });
    if (!aspecto) { const f = this.actor('fugitivo', Cine.VESTUARIO.fugitivo, 200, 244, 1.8).pose('correr'); f.ir(560, 1500, null, 'Quad.easeIn'); return prensa(1500); }
    const Y = 250, V = Cine.VESTUARIO, o = Arte.figura(aspecto), car = this.add.container(392, 0, [this.add.ellipse(0, Y + 3, 170, 10, 0x0b0820, 0.5), this.img(0, Y + 6, this.tex('c-patrulla', Cine.carro.patrulla)).setOrigin(0.5, 0.95).setScale(0.95)]).setDepth(12);
    if (destellos()) [[-6, 0xd7263d], [8, 0x3a86ff]].forEach(([d, c], i) => { const l = this.add.circle(d, Y - 78, 26, c, 0.05); car.add(l); this.tweens.add({ targets: l, alpha: 0.45, duration: 320, delay: i * 320, yoyo: true, repeat: -1, repeatDelay: 320 }); });
    const f = this.actor('fugitivo', V.fugitivo, -10, Y, 1.75).pose('andar'), p1 = this.actor('pol0', V.policia1, -58, Y + 3, 1.75).pose('andar'), p2 = this.actor('pol1', V.policia2, 42, Y + 3, 1.75).pose('andar'); f.ir(170, 1500, () => f.pose('esposado', { esposas: 1 })); p1.ir(118, 1500, () => p1.pose('esposa')); p2.ir(228, 1500, () => p2.pose('quieto').mira(-1));
    // Le quitan la capucha: se revela quién es
    this.luego(2000, () => { if (destellos()) { const fl = this.add.rectangle(0, 0, 480, 270, 0xffffff, 0.7).setOrigin(0).setDepth(28); this.tweens.add({ targets: fl, alpha: 0, duration: 380, onComplete: () => fl.destroy() }); } const c = this.add.triangle(170, Y - 62, 0, 14, 9, 0, 18, 14, 0x2a2138).setDepth(27); this.tweens.add({ targets: c, x: 140, y: Y - 116, angle: -200, alpha: 0, duration: 700 }); f.quitar(); const d = this.reo = this.actor('reo-' + clave, o, 170, Y, 1.75).pose('esposado', { esposas: 1 }); this.tweens.add({ targets: d.im, scaleY: 0.53, duration: 110, yoyo: true }); });
    this.luego(2250, () => { const c = this.add.container(170, 84, [this.add.rectangle(0, 0, 84, 84, 0xf7ecd2), this.add.image(0, 0, this.tex('cap-' + clave, () => Arte.retrato(aspecto, 'sorpresa', '#ffe9a8'))).setScale(1.62)]).setDepth(26).setScale(0.1); this.tweens.add({ targets: c, scale: 1, duration: 260, ease: 'Back.easeOut' }); this.rot = this.cartel(`Era ${alias}`, 18); this.luego(1700, () => c.destroy()); });
    this.luego(4000, () => { p2.mira(1).pose('andar').ir(340, 1000, () => p2.pose('quieto')); this.reo.pose('andar').ir(352, 1500, () => { this.reo.quitar(); this.tweens.add({ targets: car, y: 2, duration: 90, yoyo: true, repeat: 1 }); }); p1.pose('andar').ir(300, 1500, () => p1.pose('saluda')); });
    this.luego(5700, () => { this.tweens.add({ targets: car, x: 640, duration: 1100, ease: 'Quad.easeIn' }); for (let i = 0; i < 9; i++) this.luego(i * 90, () => this.polvo(car.x - 60, Y + 4)); }); prensa(6700); this.luego(6700, () => this.rot?.destroy());
  }
}
const ESCENAS = [Portada, Lugar, Encuentro, Mapa, Viaje, Rastro, Escondite, Arresto, Captura], IDS = ['portada', 'lugar', 'encuentro', 'mapa', 'viaje', 'rastro', 'escondite', 'arresto', 'captura'];
// Cada escena se crea con red de seguridad: si falla, se muestra lo que haya y la partida continúa.
for (const S of ESCENAS) { const crear = S.prototype.create; S.prototype.create = function (d) { try { crear.call(this, d); } catch (e) { anotar(this.sys.settings.key, e); if (d?.loc || d?.dest) respaldo(d.loc || d.dest, this); if (d?.alTerminar) this.time.delayedCall(1600, () => this.fin?.()); } }; }
function respaldo(loc, sc) { try { liberar(sc); const c = Arte.lamina(loc), k = 'respaldo'; if (sc.textures.exists(k)) quitar(sc.textures, k); sc.textures.addCanvas(k, c); sc.cameras.main.setZoom(2).setScroll(-240, -135); sc.add.image(0, 0, k).setOrigin(0).setScale(0.5).setDepth(100); } catch (e) { anotar('respaldo', e); } }
const recorrer = (f) => { const ver = (l) => l.forEach((o) => { f(o); if (o.list) ver(o.list); }); for (const sc of juego.scene.scenes) if (sc.children?.list) ver(sc.children.list); };
// Tras un error se oculta solo la pieza rota, no la escena entera
function reparar(e) { anotar('cuadro', e); try { recorrer((o) => { if (o.type === 'Image' && !(o.frame?.source?.image?.width > 0)) o.setVisible(false); }); } catch (x) { anotar('reparar', x); } }
// Suelta todas las imágenes que la escena actual no está usando
function liberar() {
  if (!juego) return; const usadas = new Set(); recorrer((o) => o.texture && usadas.add(o.texture.key));
  for (const k of juego.textures.getTextureKeys()) if (!usadas.has(k) && !k.startsWith('__')) quitar(juego.textures, k); const l = juego.registry.get('lugares'); if (l) juego.registry.set('lugares', l.filter((x) => usadas.has('l-' + x)));
}
// Vigilante: Phaser deja de pedir cuadros si uno falla, o si la app vuelve de segundo plano sin avisar. Aquí se reanuda.
function vigilar() {
  if (document.hidden || !juego?.isBooted) return; const quieto = performance.now() - salud.latido; if (quieto < 900) return;
  const L = juego.loop; salud.reinicios++; L.raf.stop(); L.lastTime = performance.now(); L.running = true; const lento = salud.reinicios > 2 && salud.cuadros === salud.previos; salud.previos = salud.cuadros; // sin cuadros del navegador: reloj propio
  L.raf.start((t) => { try { L.step(t); } catch (e) { reparar(e); } }, lento, 33);
}
export function crearJuego(padre, fnReducir, fnDestellos) {
  reducir = fnReducir; destellos = fnDestellos; memoria.liberar = liberar; salud.latido = performance.now();
  juego = new Phaser.Game({ type: Phaser.CANVAS, width: 960, height: 540, parent: padre, pixelArt: true, backgroundColor: '#120c1f', banner: false, audio: { noAudio: true }, input: { keyboard: false, mouse: false, touch: false }, scale: { mode: Phaser.Scale.NONE }, fps: { target: 30, forceSetTimeOut: false }, scene: ESCENAS });
  juego.canvas.setAttribute('role', 'img');
  juego.events.on('step', () => { salud.latido = performance.now(); salud.cuadros++; });
  juego.events.once('ready', () => { const L = juego.loop; L.raf.stop(); L.raf.start((t) => { try { L.step(t); } catch (e) { reparar(e); } }, false, 33); }); // un cuadro con error ya no detiene los siguientes
  setInterval(vigilar, 500); for (const ev of ['pageshow', 'focus']) addEventListener(ev, vigilar); document.addEventListener('visibilitychange', () => setTimeout(vigilar, 60));
  return juego;
}
export function mostrar(id, datos = {}, etiqueta = '') {
  const ir = () => { for (const s of IDS) if (s !== id) juego.scene.stop(s); juego.scene.stop(id); juego.scene.start(id, datos); juego.canvas.setAttribute('aria-label', etiqueta); };
  juego.isBooted && juego.scene.isBooted ? ir() : juego.events.once('ready', ir);
}
export const hablar = (ms) => activa?.hablar?.(ms);
export const saltar = () => activa?.fin?.();
export const colocar = (el) => { if (juego && juego.canvas.parentElement !== el) el.prepend(juego.canvas); };
export const lienzoJuego = () => juego.canvas;
