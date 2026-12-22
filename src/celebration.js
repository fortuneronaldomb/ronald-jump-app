// Comemorações do treino. Em 50, 100, 200, 300, 500 e 1.000 saltos, a "altura" conquistada toma a tela
// por uns segundos (desenhada no canvas #fx, que também entra no vídeo). Nos outros múltiplos de 50, só um brilho no contador.
import { t } from "./i18n.js";
import { saida } from "./gravador.js";
import { altura, desenharAltura, metros } from "./alturas.js";

const fxc = document.getElementById("fx"), fx = fxc.getContext("2d");
const treino = document.getElementById("workout"), aviso = document.getElementById("altAviso"), centro = treino.querySelector(".center");
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const SUBIDA = 1800, TOTAL = 3800, ENTRA = 220, SAI = 380;
let raf = 0, brilhoT = 0;

function tone(a, f, t0, d, type = "triangle", v = 0.12) {
  const o = a.createOscillator(), g = a.createGain();
  o.type = type;
  o.frequency.value = f;
  g.gain.setValueAtTime(v, t0);
  g.gain.exponentialRampToValueAtTime(1e-4, t0 + d);
  o.connect(g);
  g.connect(saida(a));
  o.start(t0);
  o.stop(t0 + d + 0.02);
}
// Notas subindo junto com a pessoa e um acorde na chegada ao topo.
function somAltura(a) {
  const t0 = a.currentTime;
  [392, 440, 523, 587, 659, 784, 880, 1047].forEach((f, i) => tone(a, f, t0 + i * 0.2, 0.35));
  [523, 659, 784, 1047, 1319].forEach((f) => tone(a, f, t0 + 1.7, 1.3, "triangle", 0.09));
}
function somBrilho(a) {
  tone(a, 784, a.currentTime, 0.25);
  tone(a, 1175, a.currentTime + 0.12, 0.4);
}

function letras(txt, x, y, px, peso, familia, cor, larg) {
  fx.font = `${peso} ${px}px ${familia}`;
  const w = fx.measureText(txt).width;
  if (w > larg) fx.font = `${peso} ${Math.floor(px * larg / w)}px ${familia}`;
  fx.fillStyle = cor;
  fx.fillText(txt, x, y);
}

function cena(a, p, opac) {
  const d = Math.min(devicePixelRatio || 1, 2), W = innerWidth, H = innerHeight;
  if (fxc.width !== Math.round(W * d) || fxc.height !== Math.round(H * d)) {
    fxc.width = Math.round(W * d);
    fxc.height = Math.round(H * d);
  }
  fx.setTransform(d, 0, 0, d, 0, 0);
  fx.clearRect(0, 0, W, H);
  fx.save();
  desenharAltura(fx, a, W, H, p, 0.72, 0.43);
  const disp = getComputedStyle(document.documentElement).getPropertyValue("--disp") || "sans-serif", deitado = W > H * 1.1, y = deitado ? H * 0.42 : Math.max(104, H * 0.155), x = deitado ? W * 0.2 : W / 2, larg = deitado ? W * 0.34 : W - 40, px = Math.min(46, H * 0.09);
  fx.textAlign = "center";
  fx.textBaseline = "alphabetic";
  letras(t(a.nome), x, y + px * 0.55, px, 700, disp, a.j, larg);
  letras(metros(Math.round(a.m * (1 - (1 - p) ** 3))), x, y + px * 0.55 + 26, 19, 700, '"DM Sans",system-ui,sans-serif', a.j, larg);
  fx.restore();
  fxc.style.opacity = opac;
}

export const comemorando = () => raf !== 0 || centro.classList.contains("brilho");

export function pararComemoracao() {
  cancelAnimationFrame(raf);
  raf = 0;
  fx.setTransform(1, 0, 0, 1, 0, 0);
  fx.clearRect(0, 0, fxc.width, fxc.height);
  fxc.style.opacity = "";
  treino.classList.remove("altura");
  centro.classList.remove("brilho");
}

export function celebrate(n, { actx = null, vibrate = false } = {}) {
  const a = altura(n);
  if (!a) {
    centro.classList.remove("brilho");
    void centro.offsetWidth;
    centro.classList.add("brilho");
    clearTimeout(brilhoT);
    brilhoT = setTimeout(() => centro.classList.remove("brilho"), 1300);
    if (actx) try { somBrilho(actx); } catch {}
    if (vibrate && navigator.vibrate) navigator.vibrate([40, 40, 40]);
    return;
  }
  pararComemoracao();
  treino.classList.add("altura");
  aviso.textContent = `${t(a.nome)}. ${t(a.frase)}`;
  const t0 = performance.now();
  const quadro = () => {
    const dt = performance.now() - t0;
    if (dt >= TOTAL) return pararComemoracao();
    raf = requestAnimationFrame(quadro);
    cena(a, reduce ? 1 : Math.min(1, dt / SUBIDA), Math.min(1, dt / ENTRA, (TOTAL - dt) / SAI));
  };
  raf = requestAnimationFrame(quadro);
  if (actx) try { somAltura(actx); } catch {}
  if (vibrate && navigator.vibrate) navigator.vibrate([60, 40, 60, 40, 140]);
}
