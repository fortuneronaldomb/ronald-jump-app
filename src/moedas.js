// Moedas: o crédito que a pessoa junta pulando. 1 moeda a cada 10 saltos do treino, mais um bônus quando o
// treino passa de 50, 100, 200, 300, 500 e 1.000 saltos. A mesma conta existe em server.js (moedasDe): mude nos dois.
// O desenho é todo no canvas, então a moeda também aparece no vídeo do treino.
import { ALTURAS, pulador } from "./alturas.js";

export const BONUS = { 50: 5, 100: 10, 200: 20, 300: 30, 500: 50, 1000: 100 };
export const moedasDe = (saltos) => Math.floor((saltos || 0) / 10) + ALTURAS.reduce((s, a) => s + (a.n <= saltos ? BONUS[a.n] : 0), 0);

const CLARO = "#ffe08a", OURO = "#f6bd3c", MEIO = "#dd9a24", ESCURO = "#8f570d", TAU = Math.PI * 2, LADO = 512;
const faces = new Map();

const circulo = (c, x, y, r, cor) => { c.fillStyle = cor; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };

// Troca as cores do desenho por tons de ouro, como um relevo cunhado.
function cunhar(desenhar) {
  const k = document.createElement("canvas");
  k.width = k.height = LADO;
  const c = k.getContext("2d", { willReadFrequently: true });
  desenhar(c);
  const im = c.getImageData(0, 0, LADO, LADO), d = im.data, A = [122, 70, 6], B = [255, 240, 190];
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const l = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255;
    for (let j = 0; j < 3; j++) d[i + j] = A[j] + (B[j] - A[j]) * l;
  }
  c.putImageData(im, 0, 0);
  return k;
}

// a: item de ALTURAS (moeda especial) ou null (moeda comum, com a pessoa pulando corda)
function face(a) {
  const id = a ? a.n : 0;
  if (faces.has(id)) return faces.get(id);
  const k = document.createElement("canvas"), M = LADO / 2;
  k.width = k.height = LADO;
  const c = k.getContext("2d");
  circulo(c, M, M, M, CLARO);
  circulo(c, M, M, M * 0.95, OURO);
  c.fillStyle = MEIO;
  for (let i = 0; i < 60; i++) {
    c.save();
    c.translate(M, M);
    c.rotate(i * TAU / 60);
    c.fillRect(-2.5, -M * 0.93, 5, M * 0.07);
    c.restore();
  }
  circulo(c, M, M, M * 0.82, ESCURO);
  c.save();
  c.beginPath();
  c.arc(M, M + 4, M * 0.805, 0, TAU);
  c.clip();
  c.fillStyle = a ? MEIO : OURO;
  c.fillRect(0, 0, LADO, LADO);
  if (a) {
    const e = LADO / 2 * 0.0047;
    const arte = cunhar((x) => {
      x.translate(M - 150 * e, M - 256 * e);
      x.scale(e, e);
      a.f(x);
    });
    circulo(c, M, M - 10, M * 0.52, OURO);
    c.drawImage(arte, 0, 0);
    c.fillStyle = ESCURO;
    c.fillRect(0, M + (400 - 256) * e, LADO, LADO);
  } else {
    pulador(c, M + 4, M + 162, 330, MEIO, MEIO);
    pulador(c, M, M + 156, 330, ESCURO, ESCURO);
  }
  c.restore();
  faces.set(id, k);
  return k;
}

// giro em radianos (0 = de frente). A borda aparece quando a moeda vira.
export function desenharMoeda(c, x, y, R, a = null, giro = 0) {
  const cos = Math.cos(giro), w = Math.max(0.02, Math.abs(cos)), esp = R * 0.16 * Math.sin(giro) * Math.sign(cos || 1);
  c.save();
  c.translate(x, y);
  for (let i = 10; i >= 1; i--) {
    c.fillStyle = i % 2 ? MEIO : ESCURO;
    c.beginPath();
    c.ellipse(esp * i / 10, 0, R * w, R, 0, 0, TAU);
    c.fill();
  }
  c.scale(w, 1);
  c.imageSmoothingQuality = "high";
  c.drawImage(face(cos >= 0 ? a : null), -R, -R, R * 2, R * 2);
  // reflexo em faixa que corre pela moeda enquanto ela gira
  c.beginPath();
  c.arc(0, 0, R, 0, TAU);
  c.clip();
  c.rotate(0.5);
  c.fillStyle = "rgba(255,255,255,.26)";
  const f = (Math.sin(giro) * 1.6 - 0.42) * R;
  c.fillRect(f, -R * 1.2, R * 0.2, R * 2.4);
  c.fillRect(f + R * 0.28, -R * 1.2, R * 0.07, R * 2.4);
  c.restore();
}

// Desenha a moeda num <canvas> da página. gira: dá duas voltas antes de parar de frente.
export function pintarMoeda(cv, a = null, gira = false) {
  const c = cv.getContext("2d"), M = cv.width / 2, R = M * 0.94;
  cancelAnimationFrame(cv.rjRaf || 0);
  const pinta = (ang) => { c.clearRect(0, 0, cv.width, cv.height); desenharMoeda(c, M, M, R, a, ang); };
  if (!gira) return pinta(0);
  let t0 = 0;
  const q = (agora) => {
    t0 = t0 || agora;
    const p = Math.min(1, (agora - t0) / 1600);
    pinta((1 - p) ** 3 * TAU * 2);
    if (p < 1) cv.rjRaf = requestAnimationFrame(q);
  };
  cv.rjRaf = requestAnimationFrame(q);
}
