import { saida } from "./gravador.js";
var ruido = null;
function bufferRuido(a) {
  if (ruido && ruido.sampleRate === a.sampleRate) return ruido;
  const n = Math.floor(a.sampleRate * 0.5), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  return ruido = b;
}
function vento(a, quando, dur, vol) {
  const s = a.createBufferSource();
  s.buffer = bufferRuido(a);
  const f = a.createBiquadFilter();
  f.type = "bandpass";
  f.Q.value = 1.1;
  f.frequency.setValueAtTime(500, quando);
  f.frequency.exponentialRampToValueAtTime(2600, quando + dur);
  const g = a.createGain();
  g.gain.setValueAtTime(1e-4, quando);
  g.gain.exponentialRampToValueAtTime(vol, quando + dur * 0.35);
  g.gain.exponentialRampToValueAtTime(1e-4, quando + dur);
  s.connect(f);
  f.connect(g);
  g.connect(saida(a));
  s.start(quando);
  s.stop(quando + dur + 0.02);
}
function batida(a, quando, vol) {
  const o = a.createOscillator(), g = a.createGain();
  o.type = "sine";
  o.frequency.setValueAtTime(170, quando);
  o.frequency.exponentialRampToValueAtTime(55, quando + 0.07);
  g.gain.setValueAtTime(vol, quando);
  g.gain.exponentialRampToValueAtTime(1e-4, quando + 0.09);
  o.connect(g);
  g.connect(saida(a));
  o.start(quando);
  o.stop(quando + 0.1);
  const s = a.createBufferSource();
  s.buffer = bufferRuido(a);
  const h = a.createBiquadFilter();
  h.type = "highpass";
  h.frequency.value = 2500;
  const g2 = a.createGain();
  g2.gain.setValueAtTime(vol * 0.5, quando);
  g2.gain.exponentialRampToValueAtTime(1e-4, quando + 0.025);
  s.connect(h);
  h.connect(g2);
  g2.connect(saida(a));
  s.start(quando);
  s.stop(quando + 0.03);
}
function somCorda(a, periodoMs = 500, volume = 1) {
  if (!a) return;
  const t = a.currentTime, p = Math.min(1200, Math.max(250, periodoMs)) / 1e3;
  batida(a, t, 0.22 * volume);
  vento(a, t + Math.min(0.3, p * 0.4), Math.min(0.26, p * 0.45), 0.12 * volume);
}

export { ruido, bufferRuido, vento, batida, somCorda };
