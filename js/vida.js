// La vida de cada localidad: personas, animales, vehículos, agua, música y luces que se mueven sobre la ilustración.
import * as Arte from './arte.js';
import * as Cine from './cine.js';
import { EXTRAS } from './paisajes.js';
import { LOCALIDADES, PROVINCIAS } from '../datos/geografia.js';
import { LOCALES } from '../datos/personajes.js';

// Tercer testigo: [x, y, escala, pose, hacia dónde mira]
const TERCERO = { quito: [402, 260, 1.3, 'trabaja', 1], otavalo: [372, 264, 1.3, 'toca', -1], ibarra: [430, 262, 1.35, 'baila', 1], urcuqui: [102, 264, 1.3, 'saluda', 1], yachay: [326, 264, 1.25, 'charla', 1], tulcan: [348, 264, 1.25, 'charla', 1], latacunga: [350, 256, 1.25, 'muestra', 1], pujili: [326, 266, 1.25, 'saluda', -1], ambato: [430, 262, 1.25, 'saluda', -1], riobamba: [136, 267, 1.25, 'trabaja', 1], guaranda: [440, 264, 1.25, 'trabaja', 1], ingapirca: [130, 266, 1.25, 'trabaja', 1], cuenca: [60, 230, 1.1, 'charla', 1], loja: [204, 267, 1.25, 'charla', 1], esmeraldas: [442, 264, 1.3, 'trabaja', 1], santodomingo: [334, 262, 1.3, 'trabaja', 1], montecristi: [328, 265, 1.3, 'trabaja', 1], santaelena: [266, 266, 1.3, 'busca', 1], guayaquil: [424, 264, 1.25, 'trabaja', 1], babahoyo: [292, 212, 1, 'saluda', -1], machala: [176, 267, 1.3, 'charla', 1], zaruma: [282, 262, 1.2, 'charla', -1], nuevaloja: [40, 262, 1.25, 'saluda', 1], coca: [444, 248, 1.15, 'trabaja', 1], tena: [48, 267, 1.2, 'muestra', -1], puyo: [172, 267, 1.3, 'trabaja', 1], macas: [322, 266, 1.3, 'trabaja', -1], zamora: [102, 266, 1.3, 'busca', 1], baquerizo: [300, 264, 1.25, 'saluda', 1], ayora: [272, 244, 1.05, 'charla', -1] };
// Orden: [efecto, ...datos]. Alturas y posiciones en unidades de 480x270.
const VIDA = {
  quito: [['chorro', 330, 190, 219], ['palomas', 214, 236, 6], ['cruza', 'carro:taxi', 212, 0.42, 9000, 1, 2.5], ['pasea', 264, 3]],
  otavalo: [['aves', 'condor', 1, 40, 80, 0.8], ['notas', 372, 214], ['pasea', 268, 3], ['animal', 'perro', 266, 14000]],
  ibarra: [['pasea', 267, 2], ['cruza', 'carro:bici', 266, 0.8, 12000, -1], ['notas', 430, 214], ['mariposas', 200, 206, 4]],
  urcuqui: [['humo', 404, 150], ['humo', 420, 152], ['humo', 412, 144], ['aves', 'condor', 1, 40, 70, 0.7], ['mariposas', 60, 250, 5], ['pasea', 269, 1]],
  yachay: [['pasea', 267, 2], ['cruza', 'carro:bici', 226, 0.6, 9000, 1, 2.5], ['petalos', 190, 200], ['engranaje', 0, 0]],
  tulcan: [['niebla', 190, 0.16], ['aves', 'condor', 1, 50, 90, 0.8], ['pasea', 267, 2], ['animal', 'perro', 262, 16000]],
  latacunga: [['humo', 27, 176], ['confeti'], ['notas', 270, 200], ['pasea', 268, 2], ['cruza', 'carro:camioneta', 214, 0.45, 11000, -1, 2.5]],
  pujili: [['confeti'], ['notas', 170, 196], ['pasea', 269, 2], ['cruza', 'carro:camioneta', 217, 0.5, 10000, 1, 2.5]],
  ambato: [['humo', 372, 30], ['mariposas', 90, 250, 6], ['pasea', 268, 2], ['cruza', 'carro:auto', 150, 0.3, 9000, 1, 2.5]],
  riobamba: [['humo', 79, 160], ['humo', 81, 156], ['aves', 'condor', 1, 50, 84, 0.8], ['nieve']],
  guaranda: [['confeti'], ['notas', 160, 196], ['pasea', 269, 3]],
  ingapirca: [['niebla', 172, 0.14], ['animal', 'llama', 262, 26000], ['aves', 'condor', 2, 30, 74, 0.7], ['pasea', 262, 1]],
  cuenca: [['corriente', 230, 268], ['aves', 'garza', 1, 60, 110, 0.6], ['petalos', 60, 190], ['salpica', 200, 250]],
  loja: [['notas', 330, 200], ['notas', 392, 204], ['pasea', 268, 3], ['animal', 'perro', 268, 17000]],
  esmeraldas: [['olas', 186], ['corriente', 120, 182], ['notas', 190, 214], ['cruza', 'carro:velero', 150, 0.6, 38000, -1, 2.5], ['aves', 'gaviota', 3, 40, 100, 0.6], ['fogata', 457, 256], ['humo', 457, 240]],
  santodomingo: [['mariposas', 330, 240, 6], ['aves', 'loro', 2, 60, 110, 0.6], ['pasea', 268, 1], ['animal', 'perro', 262, 15000], ['neblina', 130]],
  montecristi: [['corriente', 130, 142], ['fogata', 350, 258], ['humo', 349, 236], ['pasea', 268, 2], ['aves', 'gaviota', 2, 50, 96, 0.5]],
  santaelena: [['olas', 188], ['corriente', 116, 184], ['ballena', 300, 158], ['aves', 'gaviota', 4, 30, 96, 0.6], ['cruza', 'carro:velero', 134, 0.4, 46000, 1, 2.5]],
  guayaquil: [['corriente', 176, 202], ['cruza', 'carro:canoa', 200, 0.5, 30000, 1, 2.5], ['pasea', 267, 3], ['aves', 'gaviota', 2, 50, 110, 0.5], ['cruza', 'carro:velero', 190, 0.6, 42000, -1, 2.5]],
  babahoyo: [['corriente', 220, 266], ['aves', 'garza', 3, 60, 130, 0.6], ['lazo', 300, 176], ['salpica', 230, 240], ['mariposas', 200, 206, 3]],
  machala: [['corriente', 148, 162], ['cruza', 'carro:camioneta', 226, 0.6, 12000, 1, 2.5], ['pasea', 268, 2], ['aves', 'gaviota', 2, 50, 110, 0.5]],
  zaruma: [['humo', 60, 226], ['parpadeo', 385, 214], ['pasea', 267, 2], ['animal', 'gato', 200, 22000], ['neblina', 120]],
  nuevaloja: [['corriente', 150, 262], ['salta', 'delfin', 372, 250], ['aves', 'garza', 2, 60, 120, 0.7], ['cruza', 'carro:canoa', 180, 0.5, 40000, -1, 2.5], ['luciernagas']],
  coca: [['cruza', 'bus', 126, 0.42, 15000, 1, 1.4], ['cruza', 'carro:canoa', 188, 0.6, 26000, -1, 2.5], ['corriente', 166, 262], ['aves', 'loro', 3, 50, 100, 0.6], ['cruza', 'carro:tricimoto', 124, 0.35, 11000, -1, 1.3], ['luciernagas']],
  tena: [['corriente', 172, 266], ['salpica', 330, 196], ['salpica', 430, 246], ['balsa'], ['aves', 'loro', 2, 40, 96, 0.6], ['neblina', 120], ['luciernagas']],
  puyo: [['lluvia'], ['aves', 'guacamayo', 3, 50, 104, 1], ['pasea', 262, 1], ['neblina', 110], ['luciernagas']],
  macas: [['humo', 130, 26], ['humo', 134, 22], ['fogata', 299, 257], ['humo', 299, 244], ['aves', 'loro', 2, 60, 110, 0.6], ['mariposas', 200, 240, 5], ['luciernagas']],
  zamora: [['caida', 250, 292, 24, 200], ['rocio', 270, 200], ['colibri', 118, 196], ['colibri', 380, 182], ['mariposas', 300, 230, 5], ['corriente', 206, 262], ['luciernagas']],
  baquerizo: [['olas', 188], ['corriente', 134, 180], ['aves', 'fragata', 3, 30, 100, 0.8], ['cruza', 'carro:velero', 162, 0.5, 44000, -1, 2.5], ['salta', 'delfingris', 330, 172, 0.5], ['pasea', 268, 1]],
  ayora: [['corriente', 122, 178], ['aves', 'gaviota', 3, 30, 90, 0.6], ['salta', 'delfingris', 170, 160, 0.45], ['cruza', 'carro:velero', 150, 0.5, 50000, 1, 2.5], ['pasea', 268, 2], ['mariposas', 250, 250, 3]],
};
const az = Math.random, entre = (a, b) => a + az() * (b - a);

const E = {
  // Personas que cruzan de lado a lado
  pasea(s, y, n) {
    const L = Cine.PASEANTES[s.reg]; for (let i = 0; i < n; i++) { const d = i % 2 ? -1 : 1, k = (i + s.loc.length) % L.length, a = s.actor('paseo' + s.reg + k, L[k], -40, y - i * 2.5, i === 2 ? 1 : 1.3, d).pose('andar'); a.im.setDepth(24 - i);
      const va = () => { a.im.x = a.som.x = d > 0 ? -40 : 520; a.ir(d > 0 ? 520 : -40, entre(13000, 20000), () => s.luego(entre(800, 4000), va)); }; s.luego(300 + i * 5200, va); }
  },
  animal(s, tipo, y, ms) { const im = s.img(-40, y, s.tex('b-' + tipo, Cine.bicho[tipo])).setOrigin(0.5, 0.92).setDepth(21); s.tweens.add({ targets: im, y: y - 1.6, duration: tipo === 'llama' ? 330 : 140, yoyo: true, repeat: -1 }); const va = () => { const d = az() < 0.5 ? 1 : -1; im.setFlipX(d < 0); im.x = d > 0 ? -40 : 520; s.tweens.add({ targets: im, x: d > 0 ? 520 : -40, duration: ms, onComplete: () => s.luego(entre(2000, 7000), va) }); }; s.luego(entre(1500, 5000), va); },
  cruza(s, que, y, k, ms, d = 1, prof = 16) {
    const [g, t] = que.split(':'), im = g === 'bus' ? s.img(0, 0, s.tex('bus-coca', () => Cine.bus('Coca', '#c1503a'))) : s.img(0, 0, s.tex('c-' + t, () => Cine.carro[t]())); im.setOrigin(0.5, g === 'bus' ? 0.84 : 0.92).setScale(0.5 * k).setDepth(prof).setFlipX(d < 0).setPosition(d > 0 ? -90 : 570, y);
    const agua = ['velero', 'canoa'].includes(t); s.tweens.add({ targets: im, y: y - (agua ? 2 : 0.6), angle: agua ? 1.5 : 0, duration: agua ? 1300 : 110, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    const va = (ini) => { im.x = ini ?? (d > 0 ? -90 : 570); const fin = d > 0 ? 570 : -90; s.tweens.add({ targets: im, x: fin, duration: (ms * Math.abs(fin - im.x)) / 660, onComplete: () => s.luego(entre(1500, 7000), va) }); }; agua ? va(entre(60, 420)) : s.luego(entre(300, 3000), va);
  },
  aves(s, tipo, n, y0, y1, k) {
    for (let i = 0; i < n; i++) { const im = s.img(-40, 0, s.tex(`v-${tipo}-1`, () => Cine.ave(tipo, 1))).setDepth(5); let f = i; const plan = ['condor', 'fragata'].includes(tipo);
      s.time.addEvent({ delay: plan ? 260 : 110, loop: true, callback: () => { f++; const q = plan && f % 14 > 5 ? 1 : [0, 1, 2, 1][f % 4]; im.setTexture(s.tex(`v-${tipo}-${q}`, () => Cine.ave(tipo, q))); } });
      const va = () => { const d = az() < 0.5 ? 1 : -1, y = entre(y0, y1); im.setFlipX(d < 0).setScale(0.5 * k * entre(0.75, 1.1)).setPosition(d > 0 ? -40 : 520, y); s.tweens.add({ targets: im, x: d > 0 ? 520 : -40, duration: entre(9000, 15000) * (plan ? 1.5 : 1), onComplete: () => s.luego(entre(500, 4000), va) }); s.tweens.add({ targets: im, y: y + entre(-24, 24), duration: 2600, yoyo: true, repeat: 3, ease: 'Sine.easeInOut' }); }; s.luego(i * 1700 + 200, va); }
  },
  palomas(s, x, y, n) { for (let i = 0; i < n; i++) { const im = s.img(x + i * 11 - 20, y + (i % 3) * 5, s.tex('v-paloma-1', () => Cine.ave('paloma', 1))).setScale(0.3).setDepth(12); const xo = im.x, yo = im.y; const va = () => { let f = 0; const d = az() < 0.5 ? 1 : -1; im.setFlipX(d < 0); const t = s.time.addEvent({ delay: 80, loop: true, callback: () => { f++; const q = [0, 1, 2, 1][f % 4]; im.setTexture(s.tex('v-paloma-' + q, () => Cine.ave('paloma', q))); } }); s.tweens.add({ targets: im, x: xo + d * entre(60, 130), y: yo - entre(50, 110), duration: 1700, ease: 'Sine.easeOut', yoyo: true, hold: 500, onYoyo: () => im.setFlipX(d > 0), onComplete: () => { t.remove(); s.luego(entre(5000, 12000), va); } }); }; s.luego(entre(2500, 9000), va); } },
  mariposas(s, x, y, n) { for (let i = 0; i < n; i++) { const c = [0xffd166, 0xff9fb0, 0xf28a3c, 0x8fd0ff][i % 4], b = s.add.container(x + i * 14, y, [s.add.triangle(-2, 0, 0, 0, 4, 2, 0, 5, c), s.add.triangle(2, 0, 4, 0, 0, 2, 4, 5, c)]).setDepth(22); s.tweens.add({ targets: b.list, scaleX: 0.15, duration: 110, yoyo: true, repeat: -1 }); const va = () => s.tweens.add({ targets: b, x: x + entre(-60, 80), y: y + entre(-34, 14), duration: entre(1400, 2600), ease: 'Sine.easeInOut', onComplete: va }); va(); } },
  colibri(s, x, y) { const im = s.img(x, y, s.tex('v-colibri-0', () => Cine.ave('colibri', 0))).setDepth(22).setScale(0.55); let f = 0; s.time.addEvent({ delay: 45, loop: true, callback: () => { const q = f++ % 2 ? 0 : 2; im.setTexture(s.tex('v-colibri-' + q, () => Cine.ave('colibri', q))); } }); const va = () => { const X = x + entre(-34, 34); im.setFlipX(X < im.x); s.tweens.add({ targets: im, x: X, y: y + entre(-22, 16), duration: 420, ease: 'Quad.easeInOut', onComplete: () => s.luego(entre(500, 1700), va) }); }; va(); },
  notas(s, x, y) { s.time.addEvent({ delay: 760, loop: true, callback: () => { const c = s.add.container(x + entre(-14, 14), y, [s.add.ellipse(0, 0, 4, 3, 0xfff3b0), s.add.rectangle(1.7, -4, 1, 8, 0xfff3b0), s.add.rectangle(3, -7.5, 3.4, 1.4, 0xfff3b0)]).setDepth(23); s.tweens.add({ targets: c, y: y - 40, x: c.x + entre(-16, 16), alpha: 0, angle: entre(-20, 20), duration: 2200, onComplete: () => c.destroy() }); } }); },
  chorro(s, x, y, y1) { s.time.addEvent({ delay: 60, loop: true, callback: () => { const d = s.add.rectangle(x, y, 1.5, 1.5, 0xeafafa, 0.9).setDepth(6), X = entre(-26, 26), w = { t: 0 }; s.tweens.add({ targets: w, t: 1, duration: 620, onUpdate: () => d.setPosition(x + X * w.t, y - Math.sin(w.t * 2.4) * 14 + (y1 - y) * w.t * w.t), onComplete: () => d.destroy() }); } }); },
  corriente(s, a, b) { for (let i = 0; i < 26; i++) { const z = az(), q = s.add.rectangle(entre(0, 480), a + z * (b - a), 4 + z * 12, 1, 0xffffff, 0).setDepth(2); s.tweens.add({ targets: q, alpha: 0.8, x: '+=' + (10 + z * 14), duration: entre(700, 1500), delay: entre(0, 2500), yoyo: true, repeat: -1, repeatDelay: entre(0, 1500) }); } },
  olas(s, y) { for (let k = 0; k < 2; k++) { const g = s.add.graphics().setDepth(2); g.lineStyle(2 - k * 0.8, 0xffffff, 0.75 - k * 0.3); g.beginPath(); for (let x = -20; x <= 500; x += 6) g.lineTo(x, y + Math.sin(x / 24 + k) * 3 + Math.sin(x / 9) * 1); g.strokePath(); s.tweens.add({ targets: g, y: 6 + k * 3, x: 10, alpha: 0.15, duration: 2300 + k * 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: k * 900 }); } },
  salpica(s, x, y) { s.time.addEvent({ delay: 150, loop: true, callback: () => { const d = s.add.circle(x + entre(-16, 16), y, entre(0.8, 1.8), 0xffffff, 0.85).setDepth(7); s.tweens.add({ targets: d, y: y - entre(4, 13), x: d.x + entre(-7, 7), alpha: 0, duration: 520, onComplete: () => d.destroy() }); } }); },
  caida(s, x0, x1, y0, y1) { for (let i = 0; i < 26; i++) { const q = s.add.rectangle(entre(x0, x1), y0, entre(0.8, 2), entre(10, 26), 0xffffff, 0.5).setOrigin(0.5, 0).setDepth(2); s.tweens.add({ targets: q, y: y1 - 14, duration: entre(700, 1200), delay: entre(0, 1100), repeat: -1, ease: 'Quad.easeIn' }); } },
  rocio(s, x, y) { s.time.addEvent({ delay: 170, loop: true, callback: () => { const c = s.add.circle(x + entre(-40, 40), y, entre(4, 8), 0xffffff, 0.35).setDepth(8); s.tweens.add({ targets: c, y: y - entre(14, 34), scale: 2, alpha: 0, duration: 1900, onComplete: () => c.destroy() }); } }); },
  humo(s, x, y) { s.time.addEvent({ delay: 430, loop: true, callback: () => { const c = s.add.circle(x + entre(-2, 3), y, 3, 0xf4eef0, 0.42).setDepth(3); s.tweens.add({ targets: c, x: x + entre(10, 30), y: y - entre(28, 46), scale: 3.2, alpha: 0, duration: 2800, onComplete: () => c.destroy() }); } }); },
  fogata(s, x, y) { for (let i = 0; i < 4; i++) { const f = s.add.ellipse(x - 4 + i * 2.6, y, 3, 7, [0xffe08a, 0xff9a3c, 0xffc24a, 0xff7a2a][i], 0.9).setDepth(9).setOrigin(0.5, 1); s.tweens.add({ targets: f, scaleY: 1.6, scaleX: 0.7, duration: 130 + i * 40, yoyo: true, repeat: -1 }); } const l = s.add.circle(x, y, 26, 0xff9a3c, 0.12).setDepth(9); s.tweens.add({ targets: l, scale: 1.2, alpha: 0.2, duration: 240, yoyo: true, repeat: -1 }); },
  parpadeo(s, x, y) { const l = s.add.circle(x, y, 18, 0xffe39a, 0.22).setDepth(9); s.tweens.add({ targets: l, alpha: 0.08, duration: 320, yoyo: true, repeat: -1, repeatDelay: 500 }); },
  confeti(s) { const C = [0xe63950, 0xffd166, 0x2ec4a6, 0x3a86c8, 0xf28a3c]; for (let i = 0; i < 26; i++) { const q = s.add.rectangle(entre(0, 480), -6, 2.4, 1.6, C[i % 5], 0.9).setDepth(25); s.tweens.add({ targets: q, y: 276, angle: 720, duration: entre(5000, 9000), delay: entre(0, 6000), repeat: -1 }); s.tweens.add({ targets: q, x: '+=26', duration: entre(700, 1200), yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }); } },
  petalos(s, x, y) { for (let i = 0; i < 9; i++) { const q = s.add.ellipse(x + entre(-40, 60), y, 2.4, 1.5, 0xb68be0, 0.9).setDepth(8); s.tweens.add({ targets: q, y: y + 44, x: '+=24', angle: 260, alpha: 0.2, duration: entre(3000, 5200), delay: entre(0, 3500), repeat: -1 }); } },
  nieve(s) { for (let i = 0; i < 22; i++) { const q = s.add.rectangle(entre(150, 480), entre(20, 60), 1.2, 1.2, 0xffffff, 0.8).setDepth(1.5); s.tweens.add({ targets: q, x: '+=70', y: '+=60', alpha: 0, duration: entre(3000, 5200), delay: entre(0, 3000), repeat: -1 }); } },
  niebla(s, y, a) { for (let i = 0; i < 4; i++) { const q = s.add.ellipse(entre(-60, 500), y + i * 9 - 10, 260, 20, 0xf4f8fa, a).setDepth(4); s.tweens.add({ targets: q, x: '+=120', alpha: a * 0.4, duration: 9000 + i * 1700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }); } },
  neblina(s, y) { E.niebla(s, y, 0.1); },
  lluvia(s) { for (let i = 0; i < 60; i++) { const q = s.add.rectangle(entre(-20, 480), -12, 0.8, 9, 0xeaf4f4, 0.5).setAngle(8).setDepth(26); s.tweens.add({ targets: q, y: 280, x: '-=36', duration: entre(520, 800), delay: entre(0, 800), repeat: -1 }); } for (let i = 0; i < 12; i++) { const o = s.add.ellipse(entre(150, 330), entre(212, 264), 6, 2).setStrokeStyle(0.6, 0xffffff, 0.8).setDepth(3); s.tweens.add({ targets: o, scale: 2, alpha: 0, duration: 620, delay: entre(0, 900), repeat: -1, onRepeat: () => o.setPosition(entre(150, 330), entre(212, 264)) }); } },
  ballena(s, x, y) {
    const agua = (X, n) => { for (let i = 0; i < n; i++) { const d = s.add.circle(X + entre(-22, 22), y, entre(1, 2.6), 0xffffff, 0.95).setDepth(5); s.tweens.add({ targets: d, x: d.x + entre(-20, 20), y: y - entre(10, 40), duration: 420, yoyo: true, onComplete: () => d.destroy() }); } };
    const im = s.img(x, y + 50, s.tex('b-ballena', Cine.bicho.ballena)).setOrigin(0.5, 1).setDepth(4), co = s.img(x + 60, y + 40, s.tex('b-cola', Cine.bicho.cola)).setOrigin(0.5, 1).setDepth(4);
    const tapa = (o, h) => o.setCrop(0, 0, o.width, Math.max(0, h)); let f = 0; tapa(im, 0); tapa(co, 0);
    const surge = (o, alto, ms, luego) => { const w = { t: 0 }; s.tweens.add({ targets: w, t: 1, duration: ms, yoyo: true, ease: 'Sine.easeOut', onUpdate: () => { const h = alto * w.t; o.y = y + o.displayHeight - h; tapa(o, h * 2); }, onComplete: () => { tapa(o, 0); luego?.(); } }); };
    const va = () => { if (f++ % 2 === 0) { im.x = x + entre(-30, 40); agua(im.x, 16); surge(im, 38, 900, () => { agua(im.x, 26); s.luego(3200, va); }); } else { co.x = x + entre(-40, 60); surge(co, 20, 1000, () => { agua(co.x, 14); s.luego(3800, va); }); } }; s.luego(900, va);
  },
  salta(s, tipo, x, y, k = 0.8) { const im = s.img(x, y, s.tex('b-' + tipo, Cine.bicho[tipo])).setScale(0.5 * k).setDepth(4).setAlpha(0); const va = () => { const d = az() < 0.5 ? 1 : -1, X = x + entre(-20, 30), w = { t: 0 }; im.setFlipX(d < 0); const gotas = (px) => { for (let i = 0; i < 9; i++) { const c = s.add.circle(px + entre(-7, 7), y, 1.3, 0xffffff, 0.9).setDepth(5); s.tweens.add({ targets: c, y: y - entre(5, 16), alpha: 0, duration: 420, onComplete: () => c.destroy() }); } }; gotas(X - d * 26 * k); s.tweens.add({ targets: w, t: 1, duration: 950, onUpdate: () => { im.setPosition(X + d * (w.t - 0.5) * 56 * k, y - Math.sin(w.t * 3.14) * 26 * k).setAngle(d * (w.t - 0.5) * 80).setAlpha(Math.min(1, Math.sin(w.t * 3.14) * 4)); }, onComplete: () => { im.setAlpha(0); gotas(X + d * 26 * k); s.luego(entre(1800, 5000), va); } }); }; s.luego(1200, va); },
  luciernagas(s) { if (!s.oscuro) return; for (let i = 0; i < 26; i++) { const q = s.add.circle(entre(0, 480), entre(130, 262), 1.1, 0xe8ff8a, 0).setDepth(40); s.tweens.add({ targets: q, alpha: 0.95, x: '+=' + entre(-20, 20), y: '-=' + entre(4, 16), duration: entre(700, 1500), delay: entre(0, 2500), yoyo: true, repeat: -1 }); } },
  lazo(s, x, y) { const g = s.add.graphics().setDepth(12); let t = 0; s.cada((dt) => { t += dt / 160; g.clear(); g.lineStyle(1, 0xd9b878, 1); g.strokeEllipse(x + Math.cos(t) * 5, y - 8 + Math.sin(t) * 1.5, 24 + Math.sin(t * 2) * 4, 7); g.lineBetween(x - 1, y + 7, x + Math.cos(t) * 12, y - 6); }); },
  balsa(s) { const q = s.add.rectangle(324, 236, 118, 2, 0xffffff, 0.6).setDepth(5); s.tweens.add({ targets: q, scaleX: 1.12, alpha: 0.2, duration: 700, yoyo: true, repeat: -1 }); E.salpica(s, 268, 232); E.salpica(s, 384, 230); },
  engranaje(s) { for (const [x, y, k, d] of [[60, 226, 15, 1], [96, 236, 8, -1]]) { const g = s.add.graphics().setDepth(3); g.lineStyle(2, 0xc98a6a, 0.9); for (let a = 0; a < 6.2; a += 1.05) g.lineBetween(0, 0, Math.cos(a) * k, Math.sin(a) * k); g.setPosition(x + 0.5, y + 0.5); s.tweens.add({ targets: g, angle: 360 * d, duration: 9000, repeat: -1 }); } },
};

// Quien está quieto respira, parpadea, conversa y a veces saluda
export function persona(s, clave, o, x, y, k, pose, dir = 1) {
  const a = s.actor(clave, o, x, y, k, dir), base = pose || (o.brazo ? 'muestra' : 'respira'); a.pose(base, null, 300 + ((x * 7) % 200)); a.im.setDepth(10 + (y - 180) / 10); a.som.setDepth(9);
  if (s.quieta) return a;
  const gesto = () => { const n = pose ? base : az() < 0.45 && !o.brazo ? (az() < 0.6 ? 'charla' : 'saluda') : base; a.pose(n, null, n === base ? 300 + ((x * 7) % 200) : 210); s.luego(entre(1600, 3600), () => { a.pose(base, null, 300 + ((x * 7) % 200)); s.luego(entre(1800, 6000), gesto); }); }; s.luego(entre(800, 5000), gesto);
  const pesta = () => { a.pestanea(); s.luego(entre(2200, 5200), pesta); }; s.luego(entre(500, 3000), pesta); return a;
}
export function animar(s, loc, minimo = false) {
  s.loc = loc; s.reg = PROVINCIAS[LOCALIDADES[loc].p].r; s.quieta = minimo; const ex = EXTRAS[loc] || { gente: [], luces: [] };
  ex.gente.forEach((q) => persona(s, `p-${loc}-${q.i}`, q.o, q.x, q.y, q.o.k || 1));
  const t = TERCERO[loc]; persona(s, `p-${loc}-3`, Arte.figura(LOCALES[loc][2].a), t[0], t[1], t[2], minimo ? 'respira' : t[3], t[4]);
  if (loc === 'ibarra') { const b = s.add.container(430, 206, [s.add.rectangle(0, 0, 4, 10, 0x2f7d5a), s.add.rectangle(0, -7, 2, 5, 0x3f9a70)]).setDepth(20); if (!minimo) s.tweens.add({ targets: b, angle: 7, x: 432, duration: 300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }); }
  if (s.oscuro && ex.ventanas) { const g = s.add.graphics().setDepth(39); ex.ventanas.forEach(([x, y, w, h], i) => { if ((i * 7 + 3) % 5 > 2 && w > 4) return; g.fillStyle(0xffc860, 0.16).fillRect(x - 2, y - 2, w + 4, h + 4); g.fillStyle(0xffcf6b, 0.92).fillRect(x, y, w, h); g.fillStyle(0xfff0b8, 0.9).fillRect(x, y, w, h * 0.3); if (w > 4) g.fillStyle(0x6b4a3a, 0.9).fillRect(x + w / 2 - 0.5, y, 1, h).fillRect(x, y + h * 0.42, w, 1); }); }
  if (s.oscuro) ex.luces.forEach(([x, y]) => { for (const [k, al] of [[34, 0.1], [20, 0.16], [9, 0.3]]) { const l = s.add.circle(x, y, k, 0xffd98a, al).setDepth(41); if (!minimo && k > 9) s.tweens.add({ targets: l, alpha: al * 0.7, duration: 900, yoyo: true, repeat: -1 }); } s.add.ellipse(x, y + 58, 60, 12, 0xffd98a, 0.14).setDepth(41); });
  if (minimo) return;
  // Nubes que derivan y sus sombras
  for (let i = 0; i < 2; i++) { const n = s.img(entre(0, 480), 26 + i * 26, s.tex('nube-' + i, () => Cine.nubecita(i))).setDepth(0.5).setAlpha(0.85); s.tweens.add({ targets: n, x: 560, duration: (560 - n.x) * 190, onComplete: () => { n.x = -80; s.tweens.add({ targets: n, x: 560, duration: 120000, repeat: -1 }); } }); }
  for (const [f, ...d] of VIDA[loc]) E[f](s, ...d);
}
export const efectos = (s, l = []) => { for (const [f, ...d] of l) E[f](s, ...d); };
export const SITIOS = Object.keys(VIDA), TERCEROS = Object.keys(TERCERO);
