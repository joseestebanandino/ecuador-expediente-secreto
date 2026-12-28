// Música y efectos originales de 8 bits sintetizados con Web Audio. Sin archivos.
// Notación: "nota:duración" en semicorcheas; "-" es silencio. v = voz principal, b = bajo, p = percusión por paso (opcional).
// Música de fondo discreta: pocas notas, timbre suave, sin percusión salvo en la persecución.
const PISTAS = {
  menu: { bpm: 72, v: 'A4:8 C5:8 E5:12 D5:4 C5:16 -:16 G4:8 A4:8 C5:12 B4:4 A4:16 -:16', b: 'A2:16 E3:16 F2:16 C3:16' },
  sierra: { bpm: 70, v: 'E4:6 G4:6 A4:12 G4:6 E4:6 D4:12 -:24 D4:6 E4:6 G4:12 E4:6 D4:6 B3:12 -:24', b: 'E2:12 B2:12 G2:12 D3:12' },
  costa: { bpm: 76, v: 'G4:4 C5:4 E5:10 -:6 A4:4 C5:4 F5:10 -:6 G4:4 B4:4 D5:10 -:6 E5:6 D5:2 C5:16', b: 'C3:24 F2:24 G2:24 C3:24' },
  amazonia: { bpm: 62, v: 'D4:12 F4:4 G4:16 -:16 A4:8 G4:4 F4:4 D4:16 -:16 C4:8 D4:8 A3:16', b: 'D2:16 A2:16 D2:16 C3:16' },
  galapagos: { bpm: 60, v: 'F4:8 A4:8 C5:16 -:8 E5:8 D5:8 C5:8 A4:16 -:16 G4:8 B4:8 C5:16', b: 'F2:16 C3:16 A2:16 G2:16' },
  persecucion: { bpm: 104, v: 'E4:4 G4:4 A4:8 G4:4 E4:4 D4:8 E4:4 G4:4 B4:8 A4:4 G4:4 E4:8', b: 'E2:4 E3:4 E2:4 E3:4 G2:4 G3:4 A2:4 B2:4', p: 'k-------h-------' },
  villana: { bpm: 58, v: 'C#5:8 C5:4 G#4:12 -:8 A4:8 G#4:4 E4:12 -:8', b: 'C#2:16 A1:16 F#2:16 G#2:16' },
};
const JINGLES = {
  descubrimiento: ['square', 0.07, 'E5 G5 B5 E6'], captura: ['square', 0.13, 'C5 C5 C5 G5 - E5 G5 C6 - C6'], fracaso: ['sawtooth', 0.2, 'E4 D#4 D4 C#4'], viaje: ['triangle', 0.08, 'C4 E4 G4 C5 G4 C5'],
};
const N = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
const hz = (n) => 440 * 2 ** ((N[n.slice(0, -1)] + (+n.slice(-1) + 1) * 12 - 69) / 12);
const leer = (s) => { let t = 0; const r = s.split(' ').map((x) => { const [n, d] = x.split(':'), o = { t, d: +d, f: n === '-' ? 0 : hz(n) }; t += +d; return o; }); return { notas: r, largo: t }; };

let ctx, maestro, musica, efectos, ruido, actual = null, temporizador = null, volM = 0.3, volE = 0.5, bajo = false, mudo = false;
const listo = {};
function iniciar() {
  if (ctx) return true;
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return false;
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* solo Safari: suena aunque el iPhone esté en silencio */ }
  ctx = new A(); maestro = ctx.createGain(); maestro.connect(ctx.destination); efectos = ctx.createGain(); efectos.connect(maestro); musica = ctx.createGain(); const filtro = ctx.createBiquadFilter(); filtro.type = 'lowpass'; filtro.frequency.value = 1500; musica.connect(filtro).connect(maestro); maestro.gain.value = 0; aplicar();
  ruido = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return true;
}
function aplicar() { if (!maestro) return; const t = ctx.currentTime; maestro.gain.setTargetAtTime(mudo ? 0 : 0.5, t, 0.02); musica.gain.setTargetAtTime(volM * 0.17 * (bajo ? 0.4 : 1), t, 0.4); efectos.gain.setTargetAtTime(volE * 0.8, t, 0.02); }
function tono(f, t, d, tipo, g, dest) { if (!f) return; const o = ctx.createOscillator(), a = ctx.createGain(); o.type = tipo; o.frequency.value = f; a.gain.setValueAtTime(0, t); const at = dest === musica ? Math.min(0.09, d * 0.3) : 0.008; a.gain.linearRampToValueAtTime(g, t + at); a.gain.linearRampToValueAtTime(g * 0.6, t + Math.max(at + 0.01, d * 0.6)); a.gain.linearRampToValueAtTime(0, t + d * 0.94); o.connect(a).connect(dest); o.start(t); o.stop(t + d); }
function golpe(k, t) {
  if (k === 'k') { const o = ctx.createOscillator(), a = ctx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.1); a.gain.setValueAtTime(0.5, t); a.gain.linearRampToValueAtTime(0, t + 0.12); o.connect(a).connect(musica); o.start(t); o.stop(t + 0.13); return; }
  const s = ctx.createBufferSource(), a = ctx.createGain(), f = ctx.createBiquadFilter(), d = k === 's' ? 0.12 : 0.03; s.buffer = ruido; f.type = 'highpass'; f.frequency.value = k === 's' ? 1200 : 6000; a.gain.setValueAtTime(k === 's' ? 0.2 : 0.09, t); a.gain.linearRampToValueAtTime(0, t + d); s.connect(f).connect(a).connect(musica); s.start(t); s.stop(t + d);
}
function programar() {
  if (!actual || ctx.state !== 'running') return;
  const { p, paso } = actual; if (actual.t < ctx.currentTime) actual.t = ctx.currentTime + 0.05;
  while (actual.t < ctx.currentTime + 0.35) {
    const i = actual.i++, t = actual.t;
    for (const [z, tipo, g] of [[p.v, 'triangle', 0.3], [p.b, 'sine', 0.34]]) { const k = i % z.largo, n = z.notas.find((q) => q.t === k); if (n) tono(n.f, t, n.d * paso, tipo, g, musica); }
    const c = p.p && p.p[i % p.p.length]; if (c && c !== '-') golpe(c, t);
    actual.t += paso;
  }
}
export const audio = {
  desbloquear() { if (iniciar() && ctx.state !== 'running') ctx.resume().catch(() => {}); if (this.pendiente) { const m = this.pendiente; this.pendiente = null; this.musica(m); } },
  musica(id) {
    if (!ctx) { this.pendiente = id; return; }
    if (actual?.id === id) return;
    clearInterval(temporizador); actual = null; if (!id) return;
    const s = PISTAS[id]; listo[id] ??= { v: leer(s.v), b: leer(s.b), p: s.p };
    actual = { id, p: listo[id], paso: 60 / s.bpm / 4, t: ctx.currentTime + 0.08, i: 0 }; programar(); temporizador = setInterval(programar, 120);
  },
  jingle(id) { if (!ctx || ctx.state !== 'running') return; const [tipo, d, s] = JINGLES[id]; s.split(' ').forEach((n, i) => n !== '-' && tono(hz(n), ctx.currentTime + 0.02 + i * d, d * 1.5, tipo, 0.14, efectos)); },
  fx(id) { if (!ctx || ctx.state !== 'running') return; const t = ctx.currentTime + 0.005; if (id === 'clic') tono(660, t, 0.05, 'square', 0.1, efectos); else if (id === 'abrir') { tono(392, t, 0.05, 'square', 0.09, efectos); tono(587, t + 0.05, 0.07, 'square', 0.09, efectos); } else if (id === 'cerrar') { tono(587, t, 0.05, 'square', 0.08, efectos); tono(392, t + 0.05, 0.06, 'square', 0.08, efectos); } else if (id === 'error') { tono(160, t, 0.12, 'sawtooth', 0.14, efectos); tono(120, t + 0.12, 0.18, 'sawtooth', 0.14, efectos); } },
  volumen(m, e) { volM = m; volE = e; aplicar(); }, atenuar(si) { bajo = si; aplicar(); }, silenciar(m) { mudo = m; aplicar(); },
  pausar(si) { if (ctx) (si ? ctx.suspend() : ctx.resume()).catch(() => {}); },
  estado: () => ({ ctx: ctx?.state || 'sin iniciar', pista: actual?.id || null, pistas: Object.keys(PISTAS) }),
};
export const pistasValidas = () => Object.entries(PISTAS).map(([id, p]) => ({ id, v: leer(p.v), b: leer(p.b) }));
