// Música y efectos originales de 8 bits sintetizados con Web Audio. Sin archivos.
// Notación: "nota:duración" en semicorcheas; "-" es silencio. v = voz principal, b = bajo, p = percusión por paso.
const PISTAS = {
  menu: { bpm: 104, v: 'A4:4 C5:4 E5:6 D5:2 C5:4 B4:4 A4:8 G4:4 A4:4 C5:6 B4:2 A4:4 E4:4 A4:8 A4:4 C5:4 E5:4 G5:4 F5:6 E5:2 D5:8 E5:4 D5:4 C5:4 B4:4 A4:12 -:4', b: 'A2:8 A2:8 F2:8 E2:8 F2:8 G2:8 A2:8 E2:8 A2:8 C3:8 D3:8 D3:8 E3:8 E2:8 A2:16', p: 'k---h---s---h---' },
  // Sierra: tres tiempos y pentatónica menor, aire de sanjuanito lento
  sierra: { bpm: 112, v: 'E5:2 D5:2 E5:4 G5:4 E5:4 D5:2 B4:2 D5:4 E5:8 -:4 E5:2 D5:2 E5:4 G5:4 A5:4 G5:2 E5:2 D5:4 B4:8 -:4 B4:2 D5:2 E5:4 D5:4 B4:4 A4:2 G4:2 A4:4 B4:8 -:4 B4:2 A4:2 G4:4 E4:4 G4:4 A4:2 G4:2 E4:4 E4:8 -:4', b: 'E3:4 B2:4 E3:4 E3:4 G3:4 D3:4 E3:4 B2:4 E3:4', p: 'k---h-h-h---' },
  // Costa: seis por ocho, arpegios de marimba
  costa: { bpm: 126, v: 'G4:2 C5:2 E5:2 G5:2 E5:2 C5:2 A4:2 C5:2 F5:2 A5:2 F5:2 C5:2 G4:2 B4:2 D5:2 G5:2 D5:2 B4:2 C5:2 E5:2 G5:2 E5:4 -:2 G4:2 C5:2 E5:2 G5:2 E5:2 C5:2 A4:2 D5:2 F5:2 A5:2 G5:2 F5:2 G5:2 F5:2 D5:2 B4:2 D5:2 G4:2 C5:6 C5:4 -:2', b: 'C3:6 G2:6 F2:6 C3:6 G2:6 D3:6 C3:6 G2:6', p: 'k--h-hs--h-h', t: 'triangle' },
  // Amazonía: flauta sobre bordón
  amazonia: { bpm: 92, v: 'D5:6 F5:2 G5:8 A5:4 G5:2 F5:2 D5:8 C5:4 D5:4 F5:4 D5:4 A4:12 -:4 D5:6 F5:2 G5:4 A5:4 C6:6 A5:2 G5:8 F5:4 G5:2 F5:2 D5:4 C5:4 D5:12 -:4', b: 'D2:8 D3:8 D2:8 A2:8 D2:8 D3:8 C2:8 C3:8', p: 'k-----h-k--h----', t: 'triangle' },
  // Galápagos: olas en modo lidio
  galapagos: { bpm: 96, v: 'F4:4 A4:4 C5:4 E5:4 D5:6 B4:2 G4:8 F4:4 A4:4 C5:4 F5:4 E5:12 -:4 G5:4 E5:4 C5:4 A4:4 B4:6 C5:2 D5:8 C5:4 A4:4 G4:4 B4:4 A4:12 -:4', b: 'F2:8 C3:8 G2:8 D3:8 F2:8 C3:8 A2:8 E3:8', p: 'h---h---', t: 'triangle' },
  interrogatorio: { bpm: 118, v: 'D4:2 -:2 D4:2 F4:2 E4:4 -:4 D4:2 -:2 D4:2 A4:2 G#4:4 -:4 A4:2 G4:2 F4:2 E4:2 F4:4 D4:4 C#4:4 E4:4 D4:4 -:4', b: 'D2:4 D3:4 C2:4 C3:4 A#1:4 A#2:4 A1:4 A2:4', p: 'k-h-s-h-' },
  persecucion: { bpm: 158, v: 'E5:2 E5:2 G5:2 E5:2 A5:2 G5:2 E5:2 D5:2 E5:2 E5:2 G5:2 E5:2 B5:4 A5:4 C6:2 B5:2 A5:2 G5:2 A5:2 G5:2 E5:2 D5:2 E5:4 G5:4 E5:8', b: 'E2:2 E3:2 E2:2 E3:2 G2:2 G3:2 G2:2 G3:2 A2:2 A3:2 A2:2 A3:2 B2:2 B3:2 B2:2 B3:2', p: 'k-h-s-hh' },
  villana: { bpm: 84, v: 'C#5:6 C5:2 G#4:8 A4:6 G#4:2 E4:8 F#4:4 G#4:4 A4:4 C5:4 C#5:12 -:4', b: 'C#2:8 G#2:8 A1:8 E2:8 F#2:8 D#2:8 C#2:16', p: 'k-------h-------' },
};
const JINGLES = {
  descubrimiento: ['square', 0.07, 'E5 G5 B5 E6'], captura: ['square', 0.13, 'C5 C5 C5 G5 - E5 G5 C6 - C6'], fracaso: ['sawtooth', 0.2, 'E4 D#4 D4 C#4'], viaje: ['triangle', 0.08, 'C4 E4 G4 C5 G4 C5'],
};
const N = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
const hz = (n) => 440 * 2 ** ((N[n.slice(0, -1)] + (+n.slice(-1) + 1) * 12 - 69) / 12);
const leer = (s) => { let t = 0; const r = s.split(' ').map((x) => { const [n, d] = x.split(':'), o = { t, d: +d, f: n === '-' ? 0 : hz(n) }; t += +d; return o; }); return { notas: r, largo: t }; };

let ctx, maestro, musica, ruido, actual = null, temporizador = null, vol = 0.6, mudo = false;
const listo = {};
function iniciar() {
  if (ctx) return true;
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return false;
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* solo Safari: suena aunque el iPhone esté en silencio */ }
  ctx = new A(); maestro = ctx.createGain(); maestro.connect(ctx.destination); musica = ctx.createGain(); musica.gain.value = 0.42; musica.connect(maestro); aplicar();
  ruido = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return true;
}
function aplicar() { if (maestro) maestro.gain.setTargetAtTime(mudo ? 0 : vol * 0.5, ctx.currentTime, 0.02); }
function tono(f, t, d, tipo, g, dest) { if (!f) return; const o = ctx.createOscillator(), a = ctx.createGain(); o.type = tipo; o.frequency.value = f; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + 0.008); a.gain.setValueAtTime(g * 0.75, t + Math.max(0.01, d * 0.5)); a.gain.linearRampToValueAtTime(0, t + d * 0.94); o.connect(a).connect(dest); o.start(t); o.stop(t + d); }
function golpe(k, t) {
  if (k === 'k') { const o = ctx.createOscillator(), a = ctx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.1); a.gain.setValueAtTime(0.5, t); a.gain.linearRampToValueAtTime(0, t + 0.12); o.connect(a).connect(musica); o.start(t); o.stop(t + 0.13); return; }
  const s = ctx.createBufferSource(), a = ctx.createGain(), f = ctx.createBiquadFilter(), d = k === 's' ? 0.12 : 0.03; s.buffer = ruido; f.type = 'highpass'; f.frequency.value = k === 's' ? 1200 : 6000; a.gain.setValueAtTime(k === 's' ? 0.2 : 0.09, t); a.gain.linearRampToValueAtTime(0, t + d); s.connect(f).connect(a).connect(musica); s.start(t); s.stop(t + d);
}
function programar() {
  if (!actual || ctx.state !== 'running') return;
  const { p, paso } = actual; if (actual.t < ctx.currentTime) actual.t = ctx.currentTime + 0.05;
  while (actual.t < ctx.currentTime + 0.35) {
    const i = actual.i++, t = actual.t;
    for (const [z, tipo, g] of [[p.v, p.t, 0.16], [p.b, 'triangle', 0.26]]) { const k = i % z.largo, n = z.notas.find((q) => q.t === k); if (n) tono(n.f, t, n.d * paso, tipo, tipo === 'triangle' ? Math.max(g, 0.24) : g, musica); }
    const c = p.p[i % p.p.length]; if (c !== '-') golpe(c, t);
    actual.t += paso;
  }
}
export const audio = {
  desbloquear() { if (iniciar() && ctx.state !== 'running') ctx.resume().catch(() => {}); if (this.pendiente) { const m = this.pendiente; this.pendiente = null; this.musica(m); } },
  musica(id) {
    if (!ctx) { this.pendiente = id; return; }
    if (actual?.id === id) return;
    clearInterval(temporizador); actual = null; if (!id) return;
    const s = PISTAS[id]; listo[id] ??= { v: leer(s.v), b: leer(s.b), p: s.p, t: s.t || 'square' };
    actual = { id, p: listo[id], paso: 60 / s.bpm / 4, t: ctx.currentTime + 0.08, i: 0 }; programar(); temporizador = setInterval(programar, 120);
  },
  jingle(id) { if (!ctx || ctx.state !== 'running') return; const [tipo, d, s] = JINGLES[id]; s.split(' ').forEach((n, i) => n !== '-' && tono(hz(n), ctx.currentTime + 0.02 + i * d, d * 1.5, tipo, 0.2, maestro)); },
  fx(id) { if (!ctx || ctx.state !== 'running') return; const t = ctx.currentTime + 0.005; if (id === 'clic') tono(660, t, 0.05, 'square', 0.1, maestro); else if (id === 'abrir') { tono(392, t, 0.05, 'square', 0.09, maestro); tono(587, t + 0.05, 0.07, 'square', 0.09, maestro); } else if (id === 'cerrar') { tono(587, t, 0.05, 'square', 0.08, maestro); tono(392, t + 0.05, 0.06, 'square', 0.08, maestro); } else if (id === 'error') { tono(160, t, 0.12, 'sawtooth', 0.14, maestro); tono(120, t + 0.12, 0.18, 'sawtooth', 0.14, maestro); } else if (id === 'letra') tono(900, t, 0.015, 'square', 0.03, maestro); },
  volumen(v) { vol = v; aplicar(); }, silenciar(m) { mudo = m; aplicar(); },
  pausar(si) { if (ctx) (si ? ctx.suspend() : ctx.resume()).catch(() => {}); },
  estado: () => ({ ctx: ctx?.state || 'sin iniciar', pista: actual?.id || null, pistas: Object.keys(PISTAS) }),
};
export const pistasValidas = () => Object.entries(PISTAS).map(([id, p]) => ({ id, v: leer(p.v), b: leer(p.b) }));
