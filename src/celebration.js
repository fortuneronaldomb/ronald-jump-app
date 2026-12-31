// Comemorações do treino. Em 50, 100, 200, 300, 500 e 1.000 saltos, uma moeda especial pula na tela, mostra o bônus
// e voa para a bolsa (desenhada no canvas #fx, que também entra no vídeo). Nos outros múltiplos de 50, só um brilho no contador.
import { t } from "./i18n.js";
import { saida } from "./gravador.js";
import { altura } from "./alturas.js";
import { BONUS, desenharMoeda } from "./moedas.js";

const fxc = document.getElementById("fx"), fx = fxc.getContext("2d");
const treino = document.getElementById("workout"), aviso = document.getElementById("altAviso"), centro = treino.querySelector(".center"), bolsa = document.getElementById("bolsa");
const OURO = "#f6bd3c";
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const SUBIDA = 1100, VOO = 2900, TOTAL = 3600;
let raf = 0, brilhoT = 0, aoCair = null;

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
// Moeda girando no ar, o "plim" da chegada e outro quando cai na bolsa.
function somMoeda(a) {
  const t0 = a.currentTime;
  for (let i = 0; i < 6; i++) tone(a, 1300 + i * 90, t0 + i * 0.15, 0.09, "sine", 0.05);
  [[988, 1], [1319, 1.09]].forEach(([f, d]) => tone(a, f, t0 + d, 0.9, "triangle", 0.13));
  [[1568, 3.5], [2093, 3.57]].forEach(([f, d]) => tone(a, f, t0 + d, 0.35, "sine", 0.1));
}
export function somMoedinha(a) {
  try { tone(a, 1568, a.currentTime, 0.12, "sine", 0.06); tone(a, 2093, a.currentTime + 0.06, 0.22, "sine", 0.06); } catch {}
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

function cena(a, dt) {
  const d = Math.min(devicePixelRatio || 1, 2), W = innerWidth, H = innerHeight;
  if (fxc.width !== Math.round(W * d) || fxc.height !== Math.round(H * d)) {
    fxc.width = Math.round(W * d);
    fxc.height = Math.round(H * d);
  }
  fx.setTransform(d, 0, 0, d, 0, 0);
  fx.clearRect(0, 0, W, H);
  const css = getComputedStyle(document.documentElement), disp = css.getPropertyValue("--disp") || "sans-serif", sans = '"DM Sans",system-ui,sans-serif';
  const deitado = W > H * 1.1, cx = W / 2, cy = H * (deitado ? 0.42 : 0.43), R = Math.min(W * 0.31, H * (deitado ? 0.26 : 0.17));
  const vis = Math.min(1, dt / 250, (TOTAL - dt) / 350), txt = Math.max(0, Math.min(1, (dt - SUBIDA + 150) / 200, (VOO - dt) / 180 + 1));
  fx.globalAlpha = Math.max(0, vis) * 0.86;
  fx.fillStyle = css.getPropertyValue("--ink") || "#000";
  fx.fillRect(0, 0, W, H);
  fx.globalAlpha = txt;
  fx.textAlign = "center";
  fx.textBaseline = "alphabetic";
  const px = Math.min(64, H * 0.1), x = deitado ? W * 0.2 : cx, larg = deitado ? W * 0.32 : W - 40;
  letras(`+${BONUS[a.n]} ${t("moedas")}`, x, deitado ? H * 0.42 : cy - R - H * 0.045, px, 700, disp, OURO, larg);
  letras(t(a.nome), x, deitado ? H * 0.42 + 32 : cy + R + 36, 20, 700, sans, css.getPropertyValue("--bone") || "#fff", larg);
  fx.globalAlpha = 1;
  // sobe pulando do chão, gira, para de frente e no fim voa para a bolsa
  const s = Math.min(1, dt / SUBIDA), v = Math.max(0, (dt - VOO) / (TOTAL - VOO)), e = v * v * (3 - 2 * v);
  const pulo = 1 - (1 - s) ** 2.4, passa = Math.sin(s * Math.PI) * H * 0.05;
  const b = bolsa.getBoundingClientRect(), alvo = [b.left + 18, b.top + b.height / 2];
  const y0 = H + R - (H + R - cy) * pulo - passa;
  const giro = (1 - s) ** 2 * Math.PI * 7 + (s === 1 ? Math.sin((dt - SUBIDA) / 520) * 0.22 : 0) + e * Math.PI * 2;
  desenharMoeda(fx, cx + (alvo[0] - cx) * e, y0 + (alvo[1] - y0) * e, R + (12 - R) * e, a, giro);
}

export const comemorando = () => raf !== 0 || centro.classList.contains("brilho");

export function pararComemoracao() {
  cancelAnimationFrame(raf);
  raf = 0;
  fx.setTransform(1, 0, 0, 1, 0, 0);
  fx.clearRect(0, 0, fxc.width, fxc.height);
  if (aoCair) aoCair();
  aoCair = null;
  treino.classList.remove("altura");
  centro.classList.remove("brilho");
}

export function celebrate(n, { actx = null, vibrate = false, chegou = null } = {}) {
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
  aoCair = chegou;
  aviso.textContent = `+${BONUS[n]} ${t("moedas")}. ${t(a.nome)}`;
  const t0 = performance.now();
  const quadro = () => {
    const dt = performance.now() - t0;
    if (dt >= TOTAL) return pararComemoracao();
    raf = requestAnimationFrame(quadro);
    cena(a, reduce ? SUBIDA : dt);
  };
  raf = requestAnimationFrame(quadro);
  if (actx) try { somMoeda(actx); } catch {}
  if (vibrate && navigator.vibrate) navigator.vibrate([60, 40, 60, 40, 140]);
}
