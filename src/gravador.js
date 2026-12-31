// Grava o treino em vídeo, no próprio celular (nada é enviado): a imagem do treino, a comemoração,
// o contador e os sons do app. A música que toca em OUTRO app não entra: nenhum navegador deixa.
import { LOCALE } from "./i18n.js";
import { desenharMoeda } from "./moedas.js";

const LADO = 720;                 // lado menor do vídeo
const FPS = 30;
const BITS = 3500000;             // ~26 MB por minuto
export const LIMITE_S = 600;      // para de gravar em 10 min (o treino continua)
const TIPOS = ["video/mp4;codecs=avc1.42E028,mp4a.40.2", "video/mp4", "video/webm;codecs=vp8,opus", "video/webm"];

export function podeGravar() {
  return typeof MediaRecorder !== "undefined" && !!HTMLCanvasElement.prototype.captureStream && TIPOS.some((x) => MediaRecorder.isTypeSupported(x));
}

// Saída de som do app: vai para o alto-falante/fone e, quando está gravando, também para o vídeo.
export const saida = (a) => a.rjSaida || a.destination;

const par = (n) => 2 * Math.round(n / 2);
const pad = (n) => String(Math.floor(n)).padStart(2, "0");

let g = null;

// camadas: canvas empilhados como na tela. lerEstado(): { contagens: [{ n, rotulo, atual }], moedaNoAr, segs, kcal, frac, moedas (null = não mostra) }
export function iniciarGravacao({ camadas, lerEstado, actx, tema, aoLimite }) {
  descartarGravacao();
  if (!podeGravar()) return false;
  const w = innerWidth, h = innerHeight, k = LADO / Math.min(w, h);
  const c = document.createElement("canvas");
  c.width = par(w * k);
  c.height = par(h * k);
  const x = c.getContext("2d", { alpha: false });
  const s = { c, x, camadas, lerEstado, tema, aoLimite, partes: [], raf: 0, ultimo: 0, gravados: 0, tick: 0, ult: [], popT: [], logo: new Image(), rec: null, stream: null, som: null, fonte: getComputedStyle(document.documentElement).getPropertyValue("--disp") || "sans-serif" };
  s.logo.src = "/icons/logo.png";
  try {
    s.stream = c.captureStream(FPS);
    // Sem microfone de propósito: no iPhone, ligar o microfone derruba a qualidade da música no fone.
    if (actx && actx.state === "running") {
      const alto = actx.createGain(), fita = actx.createMediaStreamDestination();
      alto.connect(actx.destination);
      alto.connect(fita);
      actx.rjSaida = alto;
      s.som = { actx, alto };
      fita.stream.getAudioTracks().forEach((a) => s.stream.addTrack(a));
    }
    const mimeType = TIPOS.find((m) => MediaRecorder.isTypeSupported(m));
    s.rec = new MediaRecorder(s.stream, { mimeType, videoBitsPerSecond: BITS, audioBitsPerSecond: 128000 });
    s.rec.ondataavailable = (e) => { if (e.data && e.data.size) s.partes.push(e.data); };
    s.rec.onerror = () => { s.falhou = true; };
    desenhar(s, performance.now());
    s.rec.start(5000);
  } catch (e) {
    console.error("gravador", e);
    soltar(s);
    return false;
  }
  g = s;
  s.tick = performance.now();
  const laco = () => {
    if (g !== s) return;
    s.raf = requestAnimationFrame(laco);
    const agora = performance.now();
    if (agora - s.ultimo < 1000 / FPS - 4) return;
    s.ultimo = agora;
    if (s.rec.state !== "recording") { s.tick = agora; return; }
    s.gravados += (agora - s.tick) / 1000;
    s.tick = agora;
    desenhar(s, agora);
    if (s.gravados >= LIMITE_S) {
      try { s.rec.stop(); } catch {}
      if (s.aoLimite) s.aoLimite();
    }
  };
  laco();
  return true;
}

export function pausarGravacao(sim) {
  if (!g) return;
  try {
    if (sim && g.rec.state === "recording") g.rec.pause();
    else if (!sim && g.rec.state === "paused") g.rec.resume();
  } catch {}
}

function soltar(s) {
  cancelAnimationFrame(s.raf);
  if (s.som) {
    s.som.actx.rjSaida = null;
    // os últimos sons ainda terminam de tocar
    setTimeout(() => { try { s.som.alto.disconnect(); } catch {} }, 4000);
  }
  if (s.stream) s.stream.getTracks().forEach((a) => a.stop());
}

export function descartarGravacao() {
  const s = g;
  g = null;
  if (!s) return;
  s.rec.ondataavailable = null;
  try { if (s.rec.state !== "inactive") s.rec.stop(); } catch {}
  soltar(s);
}

// Fecha o vídeo e devolve um File pronto para compartilhar (ou null se não deu certo).
export async function terminarGravacao() {
  const s = g;
  if (!s) return null;
  if (s.rec.state === "recording") desenhar(s, performance.now());
  g = null;
  if (s.rec.state !== "inactive") {
    await new Promise((ok) => {
      s.rec.addEventListener("stop", ok, { once: true });
      setTimeout(ok, 8000);
      try { s.rec.stop(); } catch { ok(); }
    });
  }
  soltar(s);
  const tipo = (s.rec.mimeType || "video/mp4").split(";")[0];
  const blob = new Blob(s.partes, { type: tipo });
  if (s.falhou || blob.size < 20000) return null;
  const d = new Date();
  const nome = `ronald-jump-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${pad(d.getHours())}h${pad(d.getMinutes())}`;
  return new File([blob], nome + (/webm/.test(tipo) ? ".webm" : ".mp4"), { type: tipo });
}

function texto(x, txt, px, py, fonte, cor, alinhar = "center") {
  x.font = fonte;
  x.textAlign = alinhar;
  x.textBaseline = "alphabetic";
  x.lineJoin = "round";
  x.lineWidth = 8;
  x.strokeStyle = "rgba(0,0,0,.55)";
  x.strokeText(txt, px, py);
  x.fillStyle = cor;
  x.fillText(txt, px, py);
}

function desenhar(s, agora) {
  const { x, c } = s, W = c.width, H = c.height, cx = W / 2, e = s.lerEstado(), cor = s.tema();
  const F = (n, f = s.fonte) => `700 ${Math.round(n)}px ${f}`, SANS = '"DM Sans",system-ui,sans-serif';
  x.fillStyle = "#000";
  x.fillRect(0, 0, W, H);
  for (const cam of s.camadas) if (cam.width && cam.height) x.drawImage(cam, 0, 0, W, H);

  // topo: marca e tempo
  const m = 32, topo = Math.min(80, H * 0.06);
  if (s.logo.complete && s.logo.naturalWidth) x.drawImage(s.logo, m, topo, 76, 76);
  texto(x, "RONALD JUMP", m + 90, topo + 52, F(40), "#fff", "left");
  texto(x, `${pad(e.segs / 60)}:${pad(e.segs % 60)}`, W - m, topo + 54, F(50), "#fff", "right");
  if (e.frac > 0) {
    x.fillStyle = "rgba(255,255,255,.22)";
    x.fillRect(m, topo + 96, W - 2 * m, 8);
    x.fillStyle = cor.c1;
    x.fillRect(m, topo + 96, (W - 2 * m) * Math.min(1, e.frac), 8);
  }

  if (e.moedas != null) {
    texto(x, String(e.moedas), W - m, topo + 154, F(42), "#f6bd3c", "right");
    desenharMoeda(x, W - m - x.measureText(String(e.moedas)).width - 30, topo + 139, 20);
  }

  // contagem ao lado da pessoa, como na tela; enquanto a moeda está no ar, desce para não ficar em cima dela
  const base = H - Math.max(110, H * 0.1), n = e.contagens.length, embaixo = e.moedaNoAr;
  const y0 = topo + (e.moedas != null ? 184 : 126);
  const fator = (q) => n > 1 ? q.maior ? 1.5 : 0.86 : 1, total = e.contagens.reduce((a, q) => a + fator(q), 0);
  const px0 = embaixo ? (n > 1 ? 110 : 190) : Math.min(n > 1 ? 122 : 200, (base - 60 - y0) / (total * 1.3));
  let yAt = y0;
  const larg = embaixo ? (W - 2 * m) / n - 16 : Math.min(W * 0.36, 260);
  e.contagens.forEach((q, i) => {
    const px = px0 * fator(q);
    if (q.n !== s.ult[i]) { s.popT[i] = s.ult[i] === undefined ? -1e4 : agora; s.ult[i] = q.n; }
    const pop = 1 + 0.16 * Math.max(0, 1 - (agora - s.popT[i]) / 160), c1 = q.atual ? cor.c1 : "#fff";
    const lado = embaixo ? "center" : "right";
    const bx = embaixo ? m + (W - 2 * m) * (i + 0.5) / n : W - m, by = embaixo ? base - 88 : yAt + px * 0.76;
    yAt += px * 0.92 + 48;
    x.save();
    x.translate(bx, by);
    x.scale(pop, pop);
    texto(x, String(q.n), 0, 0, F(caber(x, String(q.n), px, larg, F)), c1, lado);
    x.restore();
    const rot = q.rotulo.toUpperCase(), fr = (z) => F(z);
    texto(x, rot, bx, by + (embaixo ? 37 : px * 0.1 + 26), fr(caber(x, rot, n > 1 ? 32 : 40, larg, fr)), n > 1 ? c1 : "#fff", lado);
  });
  texto(x, `${e.kcal.toLocaleString(LOCALE, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} KCAL`, cx, base, F(32, SANS), "#fff");
}

// tamanho da letra que cabe na largura
function caber(x, txt, px, larg, F) {
  x.font = F(px);
  return Math.min(px, px * larg / x.measureText(txt).width);
}
