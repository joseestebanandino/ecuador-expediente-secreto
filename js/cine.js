// Piezas para las secuencias animadas: fotogramas de personajes, vehículos y paisajes de carretera. Usa el pincel de js/pincel.js.
import { W, H, E, lienzo, r, vel, el, li, osc, cla, azar, cielo, sol, nube, sierra, volcan, loma, suelo, agua, arbol, selva, palmera, banano, casa, gente, POSES, HOJA, sombraEn } from './pincel.js';

// ---- Personajes. Cada fotograma mide 64x64 unidades (por escala) con los pies en (32, 56).
export const MARCO = 64, PIE = 56;
export const fotograma = (o, pose, k) => { const c = lienzo(MARCO * k, MARCO * k); gente((MARCO / 2) * k, PIE * k, { ...o, k, pose, sombra: false }); return c; };
export const VESTUARIO = {
  fugitivo: { ropa: '#3a2f4a', pan: '#1d1a2c', capucha: '#2a2138', piel: '#5a4a5a', bota: '#0e0a1a' },
  policia1: { ropa: '#3f6ea8', pan: '#1f2a44', gorra: '#1f2a44', chaleco: '#26365a', piel: '#a86f4a' },
  policia2: { ropa: '#3f6ea8', pan: '#1f2a44', gorra: '#1f2a44', chaleco: '#26365a', piel: '#6b4028' },
  policia3: { ropa: '#3f6ea8', pan: '#1f2a44', gorra: '#1f2a44', chaleco: '#26365a', piel: '#c98e62', pelo: '#4a2f22' },
  mujer: { ropa: '#1f6f78', pan: '#33415c', pelo: '#5b3a26', piel: '#c98e62', trenza: 1, chaleco: '#c98b3d' },
  hombre: { ropa: '#1f6f78', pan: '#33415c', pelo: '#5b3a26', piel: '#c98e62', chaleco: '#c98b3d' },
};
// Gente que pasea por las plazas, según la región
export const PASEANTES = {
  sierra: [{ ropa: '#fffaf0', falda: '#1a1d33', faja: '#c1121f', trenza: 1 }, { ropa: '#f4efe2', pan: '#33333f', poncho: '#9b2f3a', som: '#22202c' }, { ropa: '#2a9d8f', pan: '#33415c', piel: '#c98e62' }, { ropa: '#e8557a', falda: '#4a3a5a', som: '#6b4f3a', trenza: 1 }],
  costa: [{ ropa: '#ffd166', pan: '#457b9d', piel: '#6b4028' }, { ropa: '#fff8ee', pan: '#3b3a4a', som: '#f4e3c1' }, { ropa: '#e63950', falda: '#fff0d0', piel: '#8a5a3c' }],
  amazonia: [{ ropa: '#588157', pan: '#33415c' }, { ropa: '#ffb703', falda: '#22202c', trenza: 1 }],
  galapagos: [{ ropa: '#8fb996', pan: '#8a7a5a', som: '#d9c9a0' }, { ropa: '#48cae4', pan: '#fff8ee', piel: '#e0ac85', pelo: '#a56a3a' }],
};
export { POSES };

// ---- Objetos lanzados (24x24 unidades, centrados)
export const objeto = (t) => {
  const c = lienzo(24, 24);
  if (t === 'cuchillo') { r(3, 11, 7, 3, '#4a2c1c'); r(3, 11, 7, 1, '#8a5a36'); r(10, 10, 1.5, 5, '#d9a93c'); for (let i = 0; i < 20; i++) r(11.5 + i / 2, 10.5 + i * 0.06, 0.5, 3 - i * 0.13, i % 7 === 3 ? '#ffffff' : '#cfd8e6'); r(11.5, 13, 7, 0.5, '#7d889c'); }
  else if (t === 'botella') { r(9, 9, 6, 11, '#2f7d5a'); el(12, 9, 3, 3, '#2f7d5a'); r(11, 3, 2.5, 5, '#3f9a70'); r(10.5, 3, 3.5, 1, '#c9b48a'); r(9.5, 10, 1, 8, '#8fe0b8'); r(9, 13, 6, 4, '#f4e8c8'); }
  else if (t === 'maceta') { for (let i = 0; i < 9; i++) r(6 + i * 0.3, 11 + i, 12 - i * 0.6, 1, '#b5532f'); r(5, 10, 14, 2, '#d0704a'); for (const [a, b] of [[8, 6], [12, 3], [16, 6]]) { li(12, 10, a, b, '#2f7d42', 1); el(a, b, 2, 2, '#e63950'); r(a - 0.5, b - 0.5, 1, 1, '#ffd166'); } }
  else if (t === 'caja') { r(4, 5, 16, 14, '#a9743f'); for (const y of [5, 11.5, 18]) r(4, y, 16, 1.5, '#7a4f2a'); li(5, 6, 18, 17, '#7a4f2a', 1.5); r(4, 5, 16, 0.5, '#d9a45e'); }
  return c;
};

// ---- Vehículos
export const RUEDAS = [32, 124];
export const rueda = () => { const c = lienzo(26, 26); el(13, 13, 12, 12, '#16131f'); el(13, 13, 11, 11, '#26222f'); el(13, 13, 7, 7, '#8d93a3'); el(13, 13, 5.6, 5.6, '#c6ccd8'); for (let i = 0; i < 6; i++) { const a = i * 1.047; el(13 + Math.cos(a) * 4, 13 + Math.sin(a) * 4, 1, 1, '#4a4e5c'); } r(12, 2, 2, 2, '#4a4658'); el(13, 13, 2, 2, '#d7263d'); el(13, 13, 1, 1, '#ffd9d0'); return c; };
export function bus(destino, color = '#1f7fb8', agente = {}) {
  const c = lienzo(170, 96), x = 6, y = 18, L = 154, A = 62, gx = c.getContext('2d'), b = '#f2b632', w = '#fbf6ea';
  // maletas en la parrilla
  r(x + 14, y - 3, 92, 1, '#5a5f70'); for (let i = 0; i < 12; i++) r(x + 14 + i * 8.3, y - 6, 1, 6, '#5a5f70'); r(x + 14, y - 7, 92, 1, '#8d93a3');
  for (const [a, wd, h, q] of [[18, 16, 9, '#b5532f'], [35, 11, 12, '#2a9d8f'], [48, 18, 8, '#8a5a36'], [68, 12, 10, '#6a3fa0'], [82, 20, 7, '#d9a45e']]) { r(x + a, y - 2 - h, wd, h, q); r(x + a, y - 2 - h, wd, 1, cla(q, 0.4)); r(x + a + wd - 2, y - 2 - h, 2, h, osc(q, 0.35)); r(x + a + wd / 2 - 2, y - 3.5 - h, 4, 1.5, osc(q, 0.5)); }
  // carrocería con frente inclinado
  for (let j = 0; j < A * E; j++) { const t = j / (A * E), i = Math.max(0, 5 - j * 0.6), f = t < 0.5 ? 7 * (1 - t / 0.5) ** 1.5 : 0, cc = t < 0.07 ? cla(color, 0.45) : t < 0.62 ? color : t < 0.68 ? b : t < 0.72 ? w : t < 0.92 ? osc(color, 0.18) : '#2a2c3a'; r(x + i, y + j / E, L - i - f, 0.5, cc); }
  for (let i = 0; i < 26; i++) { const X = x + 8 + i; r(X, y + 44 - i * 0.9, 9, 1, i % 9 < 5 ? w : b); } for (let i = 0; i < 9; i++) { const X = x + 62 + i * 8; for (let k = 0; k < 4; k++) { r(X + k, y + 47 + k, 1, 1, w); r(X + 6 - k, y + 47 + k, 1, 1, w); } }
  // ventanas con pasajeros
  const piel = ['#a86f4a', '#6b4028', '#c98e62', '#8a5a3c', '#e0ac85'], pe = ['#1d1826', '#4a2f22', '#dcdfe6', '#1d1826'];
  for (let i = 0; i < 6; i++) { const X = x + 7 + i * 18; r(X, y + 8, 16, 22, '#1c2438'); r(X + 1, y + 9, 14, 20, '#5d86a8'); r(X + 1, y + 20, 14, 9, '#44688a');
    if (i === 4) { el(X + 8, y + 19, 4.6, 5, agente.pelo || '#5b3a26'); el(X + 9, y + 20, 3.6, 4.2, agente.piel || '#c98e62'); r(X + 9.5, y + 19, 1, 1.5, '#1a1220'); r(X + 11.5, y + 19, 1, 1.5, '#1a1220'); r(X + 3, y + 25, 11, 4, '#1f6f78'); r(X + 9, y + 23, 3, 0.5, '#7a3030'); }
    else if (i !== 1) { el(X + 8, y + 20, 4.4, 4.8, pe[i % 4]); el(X + 9, y + 21, 3.4, 4, piel[i % 5]); r(X + 10.5, y + 20, 1, 1.5, '#1a1220'); r(X + 3, y + 26, 11, 3, ['#c8553d', '', '#ffd166', '#8d5a97', '', '#588157'][i]); if (i === 2) { el(X + 8, y + 16, 7, 1.2, '#f4e3c1'); el(X + 8, y + 14, 4, 3, '#f4e3c1'); } }
    li(X + 2, y + 18, X + 8, y + 10, '#a9d0e6', 1); r(X + 1, y + 9, 14, 1, '#2f4a66'); r(X + 7.5, y + 9, 1, 6, '#2f4a66'); }
  // puerta y parabrisas
  r(x + 117, y + 8, 14, 46, '#1c2438'); r(x + 118, y + 9, 5.5, 44, '#6d98b8'); r(x + 124.5, y + 9, 5.5, 44, '#6d98b8'); r(x + 118, y + 34, 12, 2, osc(color, 0.3)); li(x + 119, y + 28, x + 122, y + 14, '#b8dcee', 1);
  for (let j = 0; j < 27; j++) { const f = 7 * (1 - (j + 6) / 31) ** 1.5; r(x + 134, y + 6 + j, 18.5 - f, 1, j < 2 ? '#1c2438' : j < 16 ? '#9fd0ea' : '#7fb4d4'); } r(x + 134, y + 6, 1.5, 27, '#1c2438'); el(x + 142, y + 24, 4.4, 4.8, '#4a2f22'); el(x + 143, y + 25, 3.4, 4, '#a86f4a'); r(x + 138, y + 29, 9, 4, '#fbf6ea'); li(x + 147, y + 31, x + 150, y + 25, '#22202c', 1.5); r(x + 138, y + 19, 9, 2, '#1f2a44');
  // letrero, faros, espejo, maletero
  r(x + 106, y - 9, 42, 11, '#14121c'); r(x + 107, y - 8, 40, 9, '#241a10'); gx.font = '10px VT323'; gx.fillStyle = '#ffc94a'; gx.textAlign = 'center'; gx.fillText(destino.toUpperCase().slice(0, 11), x + 127, y - 0.5, 38);
  r(x + L - 1, y + 10, 5, 1, '#22202c'); r(x + L + 2, y + 10, 3, 9, '#22202c'); r(x + L - 3, y + 44, 4, 6, '#fff6c8'); r(x + L - 3, y + 51, 4, 3, '#f28a3c'); r(x + L - 6, y + 57, 8, 4, '#5a5f70'); r(x - 1, y + 42, 3, 8, '#d7263d'); r(x - 1, y + 57, 7, 4, '#5a5f70');
  for (const d of [50, 74, 98]) { r(x + d, y + 45, 20, 11, osc(color, 0.35)); r(x + d + 0.5, y + 45.5, 19, 10, osc(color, 0.22)); r(x + d + 8, y + 47, 4, 1, '#c6ccd8'); }
  for (const d of RUEDAS) { el(d, y + A - 3, 15, 14, '#14121c'); r(d - 16, y + A, 32, 14, '#000'); const im = c.getContext('2d'); im.clearRect(d - 16, y + A, 32, 16); }
  return c;
}
export function avion() {
  const c = lienzo(190, 86), y = 40; const w = '#f6f8fb', s = '#c4cfdc', ro = '#d7263d', am = '#f2b632';
  for (let i = 0; i < 40; i++) r(8 + i * 0.55, 6 + i, 18 - i * 0.05, 1, i % 40 < 12 ? ro : i < 20 ? am : '#1f5fa8'); r(6, 34, 26, 4, s);
  for (let j = 0; j < 44; j++) { const t = j / 43, u = t * 2 - 1, m = 11 * (1 - Math.sqrt(1 - u * u * 0.96)), z = t < 0.5 ? (0.5 - t) * 40 : 0; r(14 + (t > 0.45 ? (t - 0.45) * 62 : 0), y - 11 + j / 2, 160 - m * 1.4 - (t > 0.45 ? (t - 0.45) * 62 : 0) - z * 0.35, 0.6, t < 0.12 ? '#fff' : t < 0.6 ? w : t < 0.72 ? '#1f5fa8' : t < 0.78 ? am : s); }
  for (let i = 0; i < 15; i++) { r(38 + i * 7.4, y - 5, 4, 5, '#24405f'); r(38.5 + i * 7.4, y - 4.5, 1.5, 2, '#a9d0e6'); } r(154, y - 7, 12, 5, '#24405f'); li(156, y - 4, 160, y - 7, '#a9d0e6'); r(146, y - 6, 5, 12, s); r(147, y - 5, 3, 4, '#24405f');
  for (let i = 0; i < 34; i++) r(96 - i * 1.25, y + 4 + i * 0.85, 34 - i * 0.55, 1.2, i < 2 ? '#fff' : i > 28 ? '#1f5fa8' : '#dbe3ec'); el(97, y + 15, 11, 5, '#aab6c6'); el(97, y + 14, 11, 4, w); el(107, y + 14.5, 2.5, 4.5, '#24304a'); r(88, y + 13, 14, 1, ro);
  return c;
}
export function lancha() {
  const c = lienzo(170, 90); const y = 70;
  for (const [x, o] of [[44, { ropa: '#f28a3c', pan: '#33415c' }], [62, { ropa: '#f28a3c', pan: '#33415c', piel: '#e0ac85', pelo: '#a56a3a' }], [80, { ...VESTUARIO.mujer, chaleco: '#f28a3c' }], [122, { ropa: '#fbf6ea', pan: '#1f2a44', gorra: '#1f2a44', brazo: 1 }]]) gente(x, y + 2, { ...o, k: 1.05, sombra: false });
  for (const x of [36, 100]) r(x, 24, 2, 46, '#8d93a3'); for (let i = 0; i < 9; i++) r(30 + i, 23 - i * 0.4, 78 - i * 1.4, 1, i % 2 ? '#1187b0' : '#f7fbfd'); r(134, 44, 2, 24, '#24304a'); li(136, 44, 144, 58, '#9fd0ea', 2);
  for (let j = 0; j < 17; j++) { const m = (j / 17) ** 1.5; r(14 + m * 6, y - 5 + j, 142 - m * 34, 1, j < 2 ? '#ffd166' : j < 9 ? '#f7fbfd' : j < 11 ? '#d7263d' : '#1187b0'); } r(6, y - 6, 9, 14, '#24304a'); r(6, y - 6, 9, 3, '#5a5f70');
  return c;
}

// ---- Paisajes de carretera por región: [cielo, lejos, cerca]. Las dos últimas capas son espejadas para repetirse sin costura.
const espejo = (f) => { const a = lienzo(); f(); const b = lienzo(W * 2, H), x = b.getContext('2d'); x.drawImage(a, 0, 0, W, H); x.save(); x.translate(W * 2, 0); x.scale(-1, 1); x.drawImage(a, 0, 0, W, H); x.restore(); return b; };
const TX = { lejos: ['#5d7796', '#7690ac', '#93aac0', '#b3c4d2'], verde: ['#2b5440', '#3d6f4c', '#58905a', '#7fae69', '#a9c97f'], roca: ['#40394f', '#5b5168', '#7b6e80', '#a0929a', '#c4b7b2'] };
const PASTO = ['#3c6b34', '#558a3e', '#74a74b', '#98c163', '#bfd884'];
const VIAS = {
  sierra: [() => { cielo(['#2f7fcb', '#56a3e0', '#8cc6ee', '#c4e4f5', '#eef6ee'], 180); sol(80, 40, 13, '#fff8dc', '#fff0b8', 5); nube(250, 40, 1.2); nube(400, 64, 0.8, undefined, 3); },
    () => { volcan(250, 34, 178, 190, TX.roca, { nieve: 0.5, cr: 11, s: 6 }); sierra(182, 40, TX.verde, { s: 8, f: 50 }); },
    () => { loma(110, 200, 170, 44, TX.verde, { s: 3, t: 12 }); loma(360, 204, 190, 40, PASTO, { s: 5, t: 12 }); for (let i = 0; i < 9; i++) { const q = azar(i * 31 + 5); const x = 20 + i * 50, y = 178 + q() * 12; for (let k = 0; k < 6; k++) li(x + k * 5, y, x + 12 + k * 5, y - 9, ['#c4b873', '#8fb84a', '#d9a45e'][i % 3], 1.5); } for (const [x, w, h, c] of [[60, 34, 24, '#fbf3e2'], [100, 28, 20, '#e9b795'], [300, 38, 26, '#cfe0dc'], [400, 30, 22, '#f3d9a4']]) casa(x, 206, w, h, c, { p: 1, th: 10, s: x, n: 2 }); for (const x of [24, 160, 200, 260, 360, 450]) arbol(x, 208, 18 + (x % 9), 13, HOJA, x); suelo(203, PASTO, { hasta: 222, s: 2 }); }],
  costa: [() => { cielo(['#1f7ec0', '#4aa7dc', '#8bd0ec', '#cfeef2', '#fbf4dc'], 180); sol(370, 36, 14, '#fff8dc', '#fff0b8', 5); nube(120, 46, 1.3); nube(270, 28, 0.8, undefined, 4); },
    () => { sierra(170, 26, TX.lejos, { s: 5, f: 70 }); sierra(182, 18, TX.verde, { s: 9, f: 44 }); },
    () => { suelo(178, ['#4f7f34', '#6f9a3a', '#93b84a', '#b9d26a'], { hasta: 222, s: 4 }); casa(214, 200, 52, 24, '#d9b27a', { p: 1, th: 13, techo: '#8a7a3f', s: 4, sinp: true }); for (const x of [216, 238, 260]) r(x, 200, 3, 10, '#6b4a30'); for (let i = 0; i < 9; i++) if (i !== 4) banano(18 + i * 55, 212, 0.85, true); palmera(150, 208, 74, 8, 0.9); palmera(330, 208, 84, -10, 1); palmera(452, 208, 66, 9, 0.8); }],
  amazonia: [() => { cielo(['#4d93a8', '#7db8bb', '#b2d8c8', '#dcecd2', '#f4f4dc'], 180); nube(130, 50, 1.4); nube(340, 38, 1.1, undefined, 5); },
    () => { sierra(150, 34, ['#7aa0a4', '#8fb4b0', '#a8c8bc'], { s: 7, f: 70 }); selva(134, 190, 4, [['#1b4a4a', '#27625a', '#37806a'], ['#123f36', '#1c5c44', '#2e7f50', '#4c9f5c']]); },
    () => { selva(172, 214, 9, [['#0d2f28', '#17513a', '#2a7a44', '#54a852', '#8fca62']]); for (const [x, h] of [[70, 96], [240, 116], [400, 88]]) arbol(x, 214, h, 26, HOJA, x); palmera(160, 214, 62, 8, 0.8); palmera(330, 214, 70, -8, 0.9); suelo(208, PASTO, { hasta: 222, s: 6 }); }],
  mar: [() => { cielo(['#1f7ec0', '#4aa7dc', '#8bd0ec', '#cfeef2', '#fbf4dc'], 170); sol(90, 40, 14, '#fff8dc', '#fff0b8', 5); nube(230, 44, 1.2); nube(390, 60, 1, undefined, 3); agua(160, H, ['#0f5f8a', '#1a86ae', '#3cb0c8', '#86dcdc'], { ref: 0.3 }); },
    () => { volcan(150, 118, 166, 130, ['#4a4a38', '#66654a', '#87825c', '#aaa274'], { cr: 24, s: 4, e: 1.1 }); volcan(390, 138, 166, 80, TX.lejos, { cr: 14, s: 8 }); }, () => {}],
  aire: [() => { cielo(['#1c5fae', '#3f8fd2', '#79bce8', '#b8def3', '#e8f4f2'], 230); sol(400, 44, 15, '#fff8dc', '#fff0b8', 5); },
    () => { sierra(250, 40, TX.verde, { s: 12, f: 60 }); volcan(140, 176, 252, 90, TX.roca, { nieve: 0.5, cr: 6, s: 3 }); suelo(248, PASTO, { s: 4 }); for (let i = 0; i < 6; i++) nube(40 + i * 86, 224 + (i % 3) * 14, 1.3 + (i % 2) * 0.4, undefined, i + 1); },
    () => { nube(70, 90, 1.7, undefined, 2); nube(300, 190, 2, undefined, 6); nube(430, 60, 1.2, undefined, 9); }],
};
export const via = (reg, i) => (i ? espejo(VIAS[reg][i]) : (() => { const c = lienzo(); VIAS[reg][0](); return c; })());
// Muelle de tablas para las localidades cuyo primer plano es agua
export const muelle = () => { const c = lienzo(480, 36); r(0, 0, 480, 36, '#7a5538'); for (let i = 0; i < 15; i++) { const X = i * 33; r(X, 2, 32, 34, ['#9a6f4a', '#8d6442', '#a57a52'][i % 3]); for (let k = 0; k < 5; k++) r(X + 3 + ((k * 11 + i * 5) % 22), 5 + k * 6, 9, 0.5, '#6d4a30'); r(X + 2, 4, 1, 1, '#3a2a20'); r(X + 29, 4, 1, 1, '#3a2a20'); } r(0, 0, 480, 2, '#c49a6c'); return c; };
export const poste = () => { const c = lienzo(40, 90); r(18, 4, 3, 84, '#5b3a26'); r(18, 4, 1, 84, '#8a5f40'); r(6, 12, 27, 2.5, '#5b3a26'); for (const x of [8, 19, 29]) r(x, 9, 2, 3, '#dfe8ee'); return c; };
export const letrero = (t) => { const c = lienzo(96, 60), x = c.getContext('2d'); r(20, 26, 3, 34, '#8d93a3'); r(72, 26, 3, 34, '#8d93a3'); r(4, 4, 88, 26, '#fff'); r(5.5, 5.5, 85, 23, '#1f6b3a'); x.font = '15px VT323'; x.fillStyle = '#fff'; x.textAlign = 'center'; x.fillText(t, 48, 21, 80); return c; };
export { sombraEn, vel };
