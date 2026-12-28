// Escenas de Phaser: portada, lugar, mapa y captura. Un único lienzo de 480x270 que la interfaz coloca donde haga falta.
import * as Arte from './arte.js';
import { LOCALIDADES } from '../datos/geografia.js';

/* global Phaser */
let juego, reducir = () => false;
const tex = (s, k, c) => { if (!s.textures.exists(k)) s.textures.addCanvas(k, c()); return k; };

class Portada extends Phaser.Scene {
  constructor() { super('portada'); }
  create() {
    this.add.image(0, 0, tex(this, 'portada', Arte.portada)).setOrigin(0).setScale(2);
    if (reducir()) return;
    for (let i = 0; i < 26; i++) { const e = this.add.rectangle(Math.random() * 480, Math.random() * 110, 2, 2, 0xffffff, 0.9); this.tweens.add({ targets: e, alpha: 0.15, duration: 900 + Math.random() * 2200, yoyo: true, repeat: -1 }); }
    const b = this.add.circle(440, 202, 9, 0x6de0d2, 0.35); this.tweens.add({ targets: b, scale: 1.8, alpha: 0.05, duration: 1500, yoyo: true, repeat: -1 });
  }
}
class Lugar extends Phaser.Scene {
  constructor() { super('lugar'); }
  create({ loc, hora = 12 }) {
    this.add.image(0, 0, tex(this, 'l-' + loc, () => Arte.escena(loc))).setOrigin(0).setScale(2);
    const noche = hora >= 19 || hora < 7 ? 0.42 : hora >= 17 ? 0.16 : 0;
    if (noche) this.add.rectangle(0, 0, 480, 270, 0x0b1040, noche).setOrigin(0);
    if (reducir()) return;
    const r = LOCALIDADES[loc].p;
    for (let i = 0; i < 3; i++) { const x = -40 - i * 60, y = 30 + i * 22, p = this.add.container(x, y, [this.add.rectangle(-4, 0, 6, 2, 0x22223b), this.add.rectangle(4, 0, 6, 2, 0x22223b)]); this.tweens.add({ targets: p, x: 540, duration: 14000 + i * 3500, repeat: -1, delay: i * 1800 }); this.tweens.add({ targets: p.list, scaleX: 0.5, y: 2, duration: 240, yoyo: true, repeat: -1 }); }
    const verde = ['napo', 'pastaza', 'sucumbios', 'orellana', 'morona', 'zamora', 'santodomingo'].includes(r);
    for (let i = 0; i < 14; i++) { const q = this.add.rectangle(Math.random() * 480, Math.random() * 270, 2, 2, verde ? 0xbff5a0 : 0xfff3d6, 0.55); this.tweens.add({ targets: q, x: '+=' + (30 + Math.random() * 60), y: verde ? '+=30' : '-=26', alpha: 0, duration: 4000 + Math.random() * 4000, repeat: -1 }); }
  }
}
const COLOR_VIAJE = { corta: 0xffe08a, media: 0xffe08a, larga: 0xffb35c, vuelo: 0x9be7ff, lancha: 0xb8ffd9 };
class Mapa extends Phaser.Scene {
  constructor() { super('mapa'); }
  create({ loc, destinos = [], sel = null, visitados = [], viaje = null, alTerminar }) {
    this.add.image(0, 0, tex(this, 'mapa', Arte.mapa)).setOrigin(0);
    const g = this.add.graphics(), P = Arte.PUNTOS, [x0, y0] = P[loc];
    const linea = (a, b, c, w, al) => { g.lineStyle(w, c, al); g.lineBetween(a[0], a[1], b[0], b[1]); };
    if (!viaje) destinos.forEach((d) => { linea(P[loc], P[d.id], 0x1a1026, 4, 0.55); linea(P[loc], P[d.id], COLOR_VIAJE[d.tipo], sel === d.id ? 3 : 1.5, 1); });
    for (const [id, [x, y]] of Object.entries(P)) { g.fillStyle(0x1a1026).fillRect(x - 3, y - 3, 6, 6); g.fillStyle(visitados.includes(id) ? 0xffe08a : 0xffffff).fillRect(x - 2, y - 2, 4, 4); }
    if (viaje) return this.animar(viaje, alTerminar);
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
  animar({ origen, dest, tipo }, fin) {
    const P = Arte.PUNTOS, [ax, ay] = P[origen], [bx, by] = P[dest], g = this.add.graphics(), arco = tipo === 'vuelo' ? 46 : tipo === 'lancha' ? 6 : 10;
    const pos = (t) => [ax + (bx - ax) * t, ay + (by - ay) * t - Math.sin(t * Math.PI) * arco];
    const v = this.add.graphics(); const pinta = (c, r) => { v.fillStyle(c); r.forEach((q) => v.fillRect(...q)); };
    pinta(0x1a1026, [[-9, -7, 18, 14]]);
    if (tipo === 'vuelo') { pinta(0xffffff, [[-7, -1, 14, 3], [-2, -5, 4, 11], [-7, -4, 2, 4]]); pinta(0xd7263d, [[4, -1, 3, 1]]); } else if (tipo === 'lancha') { pinta(0xffffff, [[-7, 1, 14, 3], [-5, 4, 10, 1]]); pinta(0xf2b632, [[-1, -5, 5, 6]]); } else { pinta(0xf2b632, [[-7, -5, 14, 9]]); pinta(0x9be7ff, [[-5, -3, 3, 3], [-1, -3, 3, 3], [3, -3, 3, 3]]); pinta(0x22223b, [[-5, 3, 3, 3], [3, 3, 3, 3]]); }
    this.add.text(240, 262, `${LOCALIDADES[origen].n.split(' (')[0]}  >  ${LOCALIDADES[dest].n.split(' (')[0]}`, { fontFamily: 'VT323', fontSize: '20px', color: '#fff3d6', backgroundColor: '#1a1026', padding: { x: 8, y: 2 }, resolution: 2 }).setOrigin(0.5, 1);
    let t = 0; const dur = reducir() ? 250 : 1500; let hecho = false;
    const paso = (_, dt) => { t = Math.min(1, t + dt / dur); const [x, y] = pos(t); v.setPosition(x, y); g.clear(); g.fillStyle(COLOR_VIAJE[tipo]); for (let k = 0; k < t; k += 0.05) { const [px, py] = pos(k); g.fillRect(px - 1, py - 1, 3, 3); } if (t >= 1 && !hecho) { hecho = true; this.events.off('update', paso); this.time.delayedCall(180, () => fin?.()); } };
    v.setPosition(ax, ay); this.events.on('update', paso);
  }
}
class Captura extends Phaser.Scene {
  constructor() { super('captura'); }
  create({ aspecto, exito = true, clave }) {
    this.add.image(0, 0, tex(this, 'noche', Arte.escenaCaptura)).setOrigin(0).setScale(2);
    const k = tex(this, 'cap-' + clave + exito, () => Arte.retrato(aspecto, exito ? 'sorpresa' : 'provocadora', '#ffe9a8'));
    const im = this.add.image(240, 128, k).setScale(3), m = this.add.rectangle(240, 128, 152, 152).setStrokeStyle(4, exito ? 0xf2b632 : 0x5c5a7a);
    if (exito) {
      const b = this.add.graphics(); const dib = (n) => { b.clear(); b.fillStyle(0x0c0818); for (let i = 0; i < 6; i++) b.fillRect(176 + i * 25, 54, 6, n); }; if (reducir()) return dib(148);
      const o = { n: 0 }; im.setX(-90); m.setAlpha(0);
      this.tweens.add({ targets: im, x: 240, duration: 700, ease: 'Stepped', easeParams: [10], onComplete: () => { m.setAlpha(1); this.tweens.add({ targets: o, n: 148, duration: 600, ease: 'Bounce.easeOut', onUpdate: () => dib(o.n) }); } });
      for (const [x, c] of [[40, 0xd7263d], [440, 0x3a86ff]]) { const l = this.add.circle(x, 60, 46, c, 0.35); this.tweens.add({ targets: l, alpha: 0.1, duration: 900, yoyo: true, repeat: -1 }); }
    } else if (!reducir()) this.tweens.add({ targets: [im, m], x: 640, delay: 1100, duration: 1500, ease: 'Quad.easeIn' });
  }
}
export function crearJuego(padre, fnReducir) {
  reducir = fnReducir;
  juego = new Phaser.Game({ type: Phaser.CANVAS, width: 480, height: 270, parent: padre, pixelArt: true, backgroundColor: '#120c1f', banner: false, audio: { noAudio: true }, input: { keyboard: false, mouse: false, touch: false }, scale: { mode: Phaser.Scale.NONE }, fps: { target: 30, forceSetTimeOut: false }, scene: [Portada, Lugar, Mapa, Captura] });
  juego.canvas.setAttribute('role', 'img');
  return juego;
}
export function mostrar(id, datos = {}, etiqueta = '') {
  const ir = () => { for (const s of ['portada', 'lugar', 'mapa', 'captura']) if (s !== id) juego.scene.stop(s); juego.scene.stop(id); juego.scene.start(id, datos); juego.canvas.setAttribute('aria-label', etiqueta); };
  juego.isBooted && juego.scene.isBooted ? ir() : juego.events.once('ready', ir);
}
export const colocar = (el) => { if (juego && juego.canvas.parentElement !== el) el.prepend(juego.canvas); };
export const lienzoJuego = () => juego.canvas;
