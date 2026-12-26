import { t } from "./i18n.js";
import { desenharMoeda } from "./moedas.js";
var carregar = (url) => new Promise((ok, no) => {
  const i = new Image();
  i.onload = () => ok(i);
  i.onerror = no;
  i.src = url;
});
async function gerarCartao({ contagens, treino = false, secs, kcal: kcal2, comida: comida2 = "", altura = null, moedas = 0, ritmo = "", logoUrl = "/icons/logo.png", site = "" }) {
  const W2 = 1080, H = 1920, c = document.createElement("canvas");
  c.width = W2;
  c.height = H;
  const x = c.getContext("2d");
  try {
    await document.fonts.load('900 120px "Big Shoulders Display"');
    await document.fonts.load('700 40px "DM Sans"');
  } catch {
  }
  const DISP = '900 %spx "Big Shoulders Display","Arial Narrow",Impact,sans-serif', SANS = '700 %spx "DM Sans",system-ui,sans-serif';
  const f = (m, n) => m.replace("%s", n);
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#0a0a0a");
  g.addColorStop(1, "#241006");
  x.fillStyle = g;
  x.fillRect(0, 0, W2, H);
  if (altura) desenharMoeda(x, W2 / 2, 390, 300, altura, 0); // moeda especial, com o logo no canto
  else ["#d4511a", "#e8c231", "#2bb3c0"].forEach((cor, i) => {
    x.strokeStyle = cor + "66";
    x.lineWidth = 10;
    x.beginPath();
    x.ellipse(W2 / 2, 520, 400 + i * 75, 140 + i * 34, -0.18 + i * 0.16, 0, Math.PI * 2);
    x.stroke();
  });
  try {
    const img = await carregar(logoUrl);
    x.save();
    x.beginPath();
    const [lx, ly, lr] = altura ? [800, 610, 84] : [W2 / 2, 520, 165];
    x.arc(lx, ly, lr, 0, Math.PI * 2);
    x.clip();
    x.drawImage(img, lx - lr, ly - lr, lr * 2, lr * 2);
    x.restore();
  } catch {
  }
  x.textAlign = "center";
  x.fillStyle = "#f5f0e8";
  x.font = f(DISP, 96);
  x.fillText("RONALD JUMP", W2 / 2, 800);
  // um número grande por exercício, lado a lado
  const col = (W2 - 100) / contagens.length, caber = (textos, px) => {
    x.font = f(DISP, px);
    return f(DISP, Math.floor(Math.min(px, ...textos.map((s) => px * (col - 36) / x.measureText(s).width))));
  };
  const rotulos = contagens.map((q) => q.rotulo.toUpperCase()), varios = contagens.length > 1;
  const fN = caber(contagens.map((q) => q.n), varios ? 290 : 380), fR = caber(rotulos, varios ? 70 : 84);
  contagens.forEach((q, i) => {
    const cx = 50 + col * (i + 0.5);
    x.fillStyle = "#e8c231";
    x.font = fN;
    x.fillText(q.n, cx, 1130);
    x.fillStyle = "#f5f0e8";
    x.font = fR;
    x.fillText(rotulos[i], cx, 1220);
  });
  const mm = `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`;
  x.font = f(DISP, 120);
  x.fillStyle = "#e8c231";
  x.fillText(mm, W2 * 0.3, 1400);
  x.fillText(kcal2, W2 * 0.7, 1400);
  x.font = f(SANS, 40);
  x.fillStyle = "#a49f95";
  x.fillText("TEMPO", W2 * 0.3, 1456);
  x.fillText(t("KCAL QUEIMADAS"), W2 * 0.7, 1456);
  x.fillStyle = "#f5f0e8";
  x.font = f(SANS, 54);
  if (comida2) x.fillText(comida2, W2 / 2, 1590);
  if (moedas) {
    x.font = f(DISP, 72);
    x.fillStyle = "#e8c231";
    x.fillText(`+${moedas} ${moedas === 1 ? t("moeda") : t("moedas")}`, W2 / 2, 1695);
  }
  if (ritmo) {
    x.font = f(SANS, 42);
    x.fillStyle = "#a49f95";
    x.fillText(ritmo, W2 / 2, 1775);
  }
  x.fillStyle = "#e8c231";
  x.font = f(SANS, 40);
  x.fillText(site ? (treino ? t("Treine tamb\xE9m: ") : t("Salte tamb\xE9m: ")) + site : t("Salte tamb\xE9m no Ronald Jump"), W2 / 2, 1855);
  return new Promise((ok) => c.toBlob((b) => ok(b), "image/png"));
}

export { carregar, gerarCartao };
