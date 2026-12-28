// Pixel art original dibujado por código en canvas de baja resolución (sin archivos de imagen).
import { PROVS, RLE, ANCHO, ALTO, PUNTOS } from '../datos/mapa.js';
import { PROVINCIAS } from '../datos/geografia.js';
import { pintar, pintarFija } from './paisajes.js';

const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g]; };
const azar = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

// ---------- Primitivas ----------
const rect = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, Math.ceil(w), Math.ceil(h)); };
const disco = (g, cx, cy, r, c) => { g.fillStyle = c; for (let y = -r; y <= r; y++) { const w = Math.sqrt(r * r - y * y) | 0; g.fillRect(cx - w, cy + y, w * 2 + 1, 1); } };
const elipse = (g, cx, cy, rx, ry, c) => { g.fillStyle = c; for (let y = -ry; y <= ry; y++) { const w = (rx * Math.sqrt(1 - (y * y) / (ry * ry + 0.01))) | 0; g.fillRect((cx - w) | 0, (cy + y) | 0, w * 2 + 1, 1); } };
function sombra(c, k = 0.75) { const n = parseInt(c.slice(1), 16); return `rgb(${((n >> 16) * k) | 0},${(((n >> 8) & 255) * k) | 0},${((n & 255) * k) | 0})`; }
const cache = {};
export const lamina = (loc) => pintarFija(loc);
export const escena = (loc) => { if (cache[loc]) return cache[loc]; const k = Object.keys(cache).filter((x) => !['portada', 'noche'].includes(x)); if (k.length > 2) delete cache[k[0]]; return (cache[loc] = pintar(loc)); }; // solo las últimas, para no llenar la memoria

export const portada = () => escena('portada'), escenaCaptura = () => escena('noche');

// ---------- Retratos 48x48 ----------
const PIEL = ['#f3cfb3', '#e0ac85', '#c08558', '#9a6240', '#5f3a27'], PELO = { negro: '#1d1a26', castano: '#6b432a', rojizo: '#b5482a', cano: '#dcdfe6', achiote: '#c8321f' };
export function retrato(a, expr = 'neutral', fondo = '#2a2145') {
  const [c, g] = lienzo(48, 48), p = PIEL[a.t], ps = sombra(p, 0.8), h = PELO[a.p], hs = sombra(h, 0.7), hl = sombra(h, a.p === 'negro' ? 1.7 : 1.15), X = new Set(a.x), F = a.s === 'm';
  rect(g, 0, 0, 48, 48, fondo); for (let y = 0; y < 48; y += 2) rect(g, (y / 2) % 2, y, 48, 1, 'rgba(255,255,255,.035)');
  // pelo trasero
  if (a.e === 'largo') { rect(g, 12, 12, 24, 27, hs); rect(g, 13, 11, 22, 24, h); }
  if (a.e === 'corte') { rect(g, 12, 12, 24, 19, h); rect(g, 12, 28, 24, 3, hs); }
  if (a.e === 'trenza') { rect(g, 33, 24, 5, 18, h); for (let i = 0; i < 5; i++) rect(g, 33, 26 + i * 4, 5, 1, hs); rect(g, 33, 41, 5, 2, '#d62839'); }
  if (a.e === 'cola') { rect(g, 34, 15, 6, 19, h); rect(g, 38, 17, 2, 14, hs); }
  if (a.e === 'mono') disco(g, 24, 7, 5, h);
  if (a.e === 'rizado') for (const [x, y] of [[13, 15], [35, 15], [12, 20], [36, 20], [15, 10], [33, 10], [20, 7], [28, 7]]) disco(g, x, y, 4, h);
  // cuerpo
  const c2 = a.c2 || '#f1e9d8'; rect(g, 20, 33, 8, 7, ps); for (let i = 0; i < 10; i++) rect(g, 12 - i * 0.7, 38 + i, 24 + i * 1.4, 1, a.c); rect(g, 21, 38, 6, 3, p); rect(g, 22, 41, 4, 2, c2); rect(g, 35, 41, 5, 7, sombra(a.c, 0.75));
  if (X.has('delantal')) { rect(g, 17, 42, 14, 6, '#f8f4ea'); rect(g, 17, 38, 2, 5, '#f8f4ea'); rect(g, 29, 38, 2, 5, '#f8f4ea'); }
  if (X.has('collardorado')) for (let i = 0; i < 3; i++) rect(g, 18 - i, 37 + i * 2, 12 + i * 2, 1, '#f2b632');
  if (X.has('collarsemillas')) for (let i = 0; i < 9; i++) rect(g, 15 + i * 2, 39 + Math.round(Math.sin((i / 8) * Math.PI) * 4), 2, 2, i % 2 ? '#d62839' : '#f4e3c1');
  if (X.has('collar')) { rect(g, 19, 38, 10, 1, '#cfd3e6'); rect(g, 23, 39, 3, 4, '#0b0714'); rect(g, 23, 39, 1, 1, '#fff'); }
  if (X.has('pajarita')) { rect(g, 19, 40, 4, 4, '#d62839'); rect(g, 25, 40, 4, 4, '#d62839'); rect(g, 23, 41, 2, 2, '#8d0d17'); }
  if (X.has('tatuaje')) { rect(g, 26, 34, 1, 4, '#224f7a'); rect(g, 25, 35, 3, 1, '#224f7a'); }
  // cara
  rect(g, 15, 14, 18, 17, p); rect(g, 16, 31, 16, 2, p); rect(g, 18, 33, 12, 2, p); rect(g, 31, 15, 2, 15, ps); rect(g, 28, 31, 4, 2, ps); rect(g, 13, 21, 2, 5, p); rect(g, 33, 21, 2, 5, ps); rect(g, 23, 23, 2, 4, ps); rect(g, 22, 26, 4, 1, sombra(p, 0.7));
  if (F || expr === 'alegria') { g.globalAlpha = 0.35; rect(g, 16, 26, 4, 2, '#e8556d'); rect(g, 28, 26, 4, 2, '#e8556d'); g.globalAlpha = 1; }
  // ojos y cejas según expresión
  const E = { neutral: [0, 0, 3], serio: [1, -1, 2], sorpresa: [-2, 0, 4], alegria: [-1, 0, 2], preocupado: [0, 1, 3], pensativo: [-1, -1, 3], triste: [0, 1, 2], provocadora: [-1, -1, 2], misteriosa: [0, 0, 2], calculadora: [1, -1, 2] }[expr] || [0, 0, 3];
  for (const [x, m] of [[17, 1], [26, -1]]) {
    if (X.has('sombraojos')) rect(g, x, 19, 5, 2, '#5b2a86');
    rect(g, x, 21, 5, E[2], '#fff'); rect(g, x + (expr === 'pensativo' ? 3 : 2), 21, 2, E[2], '#1d1420'); if (F) rect(g, x - (m > 0 ? 1 : -4), 20, 2, 1, '#1d1420'); rect(g, x, 20, 5, 1, '#1d1420'); if (expr === 'alegria') rect(g, x, 23, 5, 1, p);
    const y = 17 + E[0]; for (let i = 0; i < 5; i++) rect(g, x + i, y + (E[1] ? Math.round(((m > 0 ? i : 4 - i) / 4) * -E[1] * 1.6 + (E[1] > 0 ? 1 : 0)) : 0), 1, F ? 1 : 2, a.p === 'cano' ? '#9aa0ae' : hs);
  }
  // boca
  const lab = X.has('labios') ? '#d7263d' : F ? '#b8434f' : sombra(p, 0.55);
  if (expr === 'alegria') { rect(g, 19, 29, 10, 1, lab); rect(g, 20, 30, 8, 2, '#fff'); rect(g, 21, 32, 6, 1, lab); } else if (expr === 'sorpresa') { rect(g, 22, 29, 4, 4, '#5a1f2b'); rect(g, 23, 31, 2, 2, lab); } else if (expr === 'preocupado' || expr === 'triste') { rect(g, 21, 29, 6, 1, lab); rect(g, 20, 30, 1, 1, lab); rect(g, 27, 30, 1, 1, lab); } else if (expr === 'provocadora' || expr === 'misteriosa' || expr === 'calculadora') { rect(g, 20, 30, 7, 1, lab); rect(g, 27, 29, 2, 1, lab); rect(g, 21, 31, 5, 1, lab); } else rect(g, 20, 30, 8, X.has('labios') ? 2 : 1, lab);
  // marcas
  if (X.has('cicatriz')) { rect(g, 28, 15, 1, 3, '#f7e1d3'); rect(g, 29, 18, 1, 3, '#f7e1d3'); rect(g, 30, 16, 1, 2, '#8a3a34'); }
  if (X.has('lunar')) rect(g, 29, 28, 2, 2, '#2b1410');
  // pelo delantero
  if (a.e === 'calvo') { rect(g, 14, 18, 2, 7, h); rect(g, 32, 18, 2, 7, h); rect(g, 17, 11, 14, 3, p); rect(g, 19, 12, 5, 1, sombra(p, 1.15)); }
  else if (a.e === 'turbante') { rect(g, 13, 8, 22, 8, a.c2 || '#fcbf49'); rect(g, 15, 5, 18, 4, a.c2 || '#fcbf49'); for (let i = 0; i < 4; i++) rect(g, 14 + i * 5, 6 + (i % 2) * 3, 4, 2, '#d62839'); disco(g, 31, 6, 4, '#f77f00'); }
  else { rect(g, 15, 10, 18, 5, h); rect(g, 17, 8, 14, 3, h); rect(g, 13, 13, 3, 8, h); rect(g, 32, 13, 3, 8, h); rect(g, 19, 9, 7, 1, hl); if (a.e === 'corte') { rect(g, 15, 14, 18, 2, h); rect(g, 12, 14, 3, 15, h); rect(g, 33, 14, 3, 15, hs); } if (a.e === 'punta') for (let i = 0; i < 6; i++) rect(g, 15 + i * 3, 5 + (i % 2) * 2, 2, 5, h); if (a.e === 'rizado') for (let i = 0; i < 5; i++) disco(g, 16 + i * 4, 11, 3, i % 2 ? h : hl); if (a.e === 'largo') rect(g, 24, 13, 9, 2, h); if (a.e === 'mono' || a.e === 'trenza') { rect(g, 24, 10, 1, 4, hs); } }
  if (X.has('bigote')) { rect(g, 19, 28, 10, 2, h); rect(g, 18, 29, 2, 1, h); rect(g, 28, 29, 2, 1, h); }
  if (X.has('barba')) { rect(g, 15, 27, 3, 6, h); rect(g, 30, 27, 3, 6, h); rect(g, 17, 32, 14, 4, h); rect(g, 19, 28, 10, 1, h); rect(g, 20, 36, 8, 1, hs); }
  if (X.has('gafas') || X.has('gafasaviador')) { const k = X.has('gafasaviador') ? '#8a5a2a' : '#f2c14e', y = X.has('gafasaviador') ? 11 : 19; for (const x of [16, 25]) { rect(g, x, y, 7, 1, k); rect(g, x, y + 6, 7, 1, k); rect(g, x - 1, y + 1, 1, 5, k); rect(g, x + 7, y + 1, 1, 5, k); if (y === 11) rect(g, x, y + 1, 7, 5, '#9fd0ea'); } rect(g, 23, y + 2, 2, 1, k); }
  if (X.has('aretes')) { rect(g, 13, 26, 2, 3, '#f2c14e'); rect(g, 33, 26, 2, 3, '#f2c14e'); }
  if (X.has('auriculares')) { rect(g, 13, 7, 22, 2, '#22283f'); rect(g, 11, 17, 4, 8, '#22283f'); rect(g, 33, 17, 4, 8, '#22283f'); rect(g, 12, 19, 1, 4, '#7dff9a'); }
  const so = X.has('sombreroblanco') ? '#f7efd9' : '#7a5236';
  if (X.has('sombrero') || X.has('sombreroblanco')) { rect(g, 8, 12, 32, 3, so); rect(g, 8, 14, 32, 1, sombra(so)); rect(g, 15, 4, 18, 8, so); rect(g, 17, 3, 14, 1, so); rect(g, 15, 10, 18, 2, '#22223b'); }
  if (X.has('gorra')) { rect(g, 14, 6, 20, 7, a.c); rect(g, 16, 4, 16, 2, a.c); rect(g, 10, 12, 20, 2, sombra(a.c, 0.7)); rect(g, 21, 7, 5, 3, '#fff'); }
  if (X.has('boina')) { elipse(g, 22, 8, 13, 4, '#3a2f4a'); rect(g, 22, 3, 2, 2, '#3a2f4a'); }
  if (X.has('casco')) { rect(g, 13, 7, 22, 6, '#ffd60a'); rect(g, 16, 4, 16, 3, '#ffd60a'); rect(g, 11, 12, 26, 2, '#d9a400'); rect(g, 22, 7, 5, 4, '#fff'); }
  if (X.has('penacho')) { rect(g, 13, 9, 22, 4, '#f2c14e'); rect(g, 12, 0, 24, 9, '#d62839'); for (let i = 0; i < 5; i++) { rect(g, 13 + i * 5, 2, 3, 3, '#dff3fa'); rect(g, 13 + i * 5, 6, 3, 2, i % 2 ? '#06d6a0' : '#ffd166'); } }
  rect(g, 0, 47, 48, 1, '#0c0818'); return c;
}
export const aspectoJugador = (gen) => (gen === 'mujer' ? { s: 'm', t: 2, p: 'castano', e: 'cola', x: [], c: '#1f6f78', c2: '#f2b632' } : { s: 'h', t: 2, p: 'castano', e: 'corto', x: [], c: '#1f6f78', c2: '#f2b632' });
export function silueta() { const [c, g] = lienzo(48, 48); rect(g, 0, 0, 48, 48, '#2a2145'); disco(g, 24, 20, 11, '#0c0818'); rect(g, 9, 38, 30, 10, '#0c0818'); rect(g, 13, 34, 22, 6, '#0c0818'); rect(g, 22, 15, 5, 2, '#d7263d'); rect(g, 26, 17, 2, 4, '#d7263d'); rect(g, 23, 20, 3, 2, '#d7263d'); rect(g, 23, 24, 2, 2, '#d7263d'); return c; }

// ---------- Mapa ----------
let malla;
export function mallaMapa() { if (!malla) { malla = new Uint8Array(ANCHO * ALTO); let i = 0; for (const s of RLE.split(' ')) { const [a, b] = s.includes(':') ? s.split(':') : [0, s]; const n = parseInt(b, 16); malla.fill(+a, i, i + n); i += n; } } return malla; }
export const COL_REGION = { costa: ['#e9a13b', '#f2b750', '#d98f2e', '#f7c668'], sierra: ['#b4573f', '#c96a4d', '#a04a38', '#d67d5e'], amazonia: ['#2f8f5b', '#3ca66c', '#267a4d', '#4dba7d'], galapagos: ['#8a63c9', '#8a63c9', '#8a63c9', '#8a63c9'] };
export function mapa() {
  const [c, g] = lienzo(ANCHO, ALTO), m = mallaMapa(), n = (s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5), 16)];
  const im = g.createImageData(ANCHO, ALTO), d = im.data, reg = PROVS.map((p, i) => n(COL_REGION[PROVINCIAS[p].r][(i * 3 + (i >> 2)) % 4]));
  const lim = Array.from({ length: ALTO }, (_, y) => { let a = -1, b = -1; for (let x = 160; x < ANCHO; x++) if (m[y * ANCHO + x]) { if (a < 0) a = x; b = x; } return [a, b]; });
  for (let y = 0; y < ALTO; y++) for (let x = 0; x < ANCHO; x++) {
    const i = y * ANCHO + x, v = m[i], o = i * 4; let k;
    if (v) { const b = (x < ANCHO - 1 && m[i + 1] !== v) || (y < ALTO - 1 && m[i + ANCHO] !== v); k = reg[v - 1]; if (b) k = [44, 24, 40]; else if ((x + y * 3) % 11 === 0) k = k.map((z) => z * 0.93); }
    else {
      let cerca = false; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2], [2, 2], [-2, -2]]) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < ANCHO && Y < ALTO && m[Y * ANCHO + X]) cerca = true; }
      const [iz, de] = lim[y], vecino = x > 160 && (x > 335 || de >= 0 && (y > 215 && x > 285 || x > 322 && y < 60) ? true : de >= 0 ? x > de || (y > 206 && x < iz && x > 262 - (y - 206) * 1.1) : y < 135 ? x > 322 : x > 200); // Colombia y Perú
      k = vecino ? ((x + y) % 6 === 0 ? [74, 62, 92] : [62, 52, 80]) : cerca ? [94, 176, 205] : (x + ((y >> 2) % 2) * 9) % 18 < 5 && y % 4 === 0 ? [40, 88, 134] : [29, 70, 115];
    }
    d[o] = k[0]; d[o + 1] = k[1]; d[o + 2] = k[2]; d[o + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  // recuadro de Galápagos y brújula
  g.fillStyle = '#f2e6c9'; g.fillRect(10, 12, 132, 1); g.fillRect(10, 132, 132, 1); g.fillRect(10, 12, 1, 121); g.fillRect(141, 12, 1, 121);
  const bx = 40, by = 218; disco(g, bx, by, 15, '#1d1230'); disco(g, bx, by, 13, '#f2e6c9'); for (let i = 0; i < 11; i++) { rect(g, bx - (11 - i) * 0.25, by - 11 + i - 1, (i) * 0.35 + 1, 1, '#d7263d'); rect(g, bx - i * 0.18, by + 11 - i, i * 0.35 + 1, 1, '#1d1230'); } rect(g, bx - 1, by - 1, 3, 3, '#f2b632');
  g.font = '16px VT323'; g.fillStyle = '#a996c9'; g.fillText('Colombia', 400, 22); g.fillText('Perú', 400, 226); g.fillStyle = '#8fc4e6'; g.fillText('Océano Pacífico', 86, 190); g.fillStyle = '#f2e6c9'; g.fillText('Galápagos', 16, 128);
  return c;
}
export { PUNTOS, ANCHO as MAPA_W, ALTO as MAPA_H };

// Del retrato (cara) a la figura de cuerpo entero que usa el pincel
export function figura(a) {
  const x = new Set(a.x), F = a.s === 'm', largo = ['trenza', 'cola', 'largo'].includes(a.e);
  return { piel: PIEL[a.t], pelo: PELO[a.p], ropa: a.c, pan: '#33333f', falda: F && (a.e === 'trenza' || a.e === 'mono' || a.e === 'turbante') ? (a.c2 || '#3a3050') : undefined, trenza: largo && F ? 1 : 0, som: x.has('sombreroblanco') ? '#f7efd9' : x.has('sombrero') || x.has('casco') ? (x.has('casco') ? '#ffd60a' : '#7a5236') : a.e === 'turbante' ? (a.c2 || '#fcbf49') : undefined, gorra: x.has('gorra') ? a.c : x.has('boina') ? '#3a2f4a' : undefined, gafas: x.has('gafas') ? '#f2c14e' : undefined, barba: x.has('barba') ? 1 : 0, bigote: x.has('bigote') ? 1 : 0, faja: x.has('delantal') ? '#f8f4ea' : undefined };
}
