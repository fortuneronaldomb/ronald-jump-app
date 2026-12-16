import { t, LANG } from "./i18n.js";
var JumpCounter = class {
  constructor({ up = 0.05, down = 0.02, minGap = 230 } = {}) {
    this.up = up;
    this.down = down;
    this.minGap = minGap;
    this.reset();
  }
  reset() {
    this.ema = null;
    this.base = null;
    this.state = "ground";
    this.count = 0;
    this.peak = 0;
    this.armed = true;
    this.v = 0;
    this.pt = null;
    this.lastTake = -1e9;
    this.lastLand = 0;
    this.period = 600;
    this.glitch = 0;
    this.h = 0;
    this.low = 0;
    this.lg = 0;
    this.sc = 0;
    this.sc0 = null;
    this.altoDesde = 0;
  }
  rebase() {
    this.ema = null;
    this.base = null;
    this.state = "ground";
    this.armed = true;
    this.v = 0;
    this.pt = null;
    this.peak = 0;
    this.sc0 = null;
    this.altoDesde = 0;
  }
  decolar(t, h) {
    this.state = "air";
    this.peak = h;
    this.low = h;
    if (this.lastTake > 0) this.period = Math.min(1500, Math.max(250, t - this.lastTake));
    this.lastTake = t;
  }
  update(y, scale, t) {
    let jumped = false;
    if (!(scale > 0)) return { jumped, count: this.count, state: this.state, h: this.h };
    if (this.ema === null) {
      this.ema = y;
      this.base = y;
    }
    if (this.pt !== null && t - this.pt > 800) {
      this.state = "ground";
      this.armed = true;
      this.v = 0;
      this.peak = 0;
      this.ema = y;
      this.base = y;
      this.pt = null;
      this.glitch = 0;
      this.sc0 = null;
      this.altoDesde = 0;
    }
    this.sc = this.sc ? this.sc + 0.3 * (scale - this.sc) : scale;
    if (!this.sc0) this.sc0 = this.sc;
    else if (Math.abs(this.sc / this.sc0 - 1) > 0.25) {
      this.rebase();
      this.sc = scale;
      return this.update(y, scale, t);
    }
    if (Math.abs(y - this.ema) > 0.7 * scale && this.glitch < 3) {
      this.glitch++;
      return { jumped, count: this.count, state: this.state, h: this.h };
    }
    this.glitch = 0;
    if (this.state === "air" && t - this.lastTake > 1e3) {
      this.rebase();
      return this.update(y, scale, t);
    }
    if (this.state === "ground" && (this.base - this.ema) / scale > this.up && Math.abs(this.v) < 0.2) {
      if (!this.altoDesde) this.altoDesde = t;
      else if (t - this.altoDesde > 600) {
        this.rebase();
        return this.update(y, scale, t);
      }
    } else this.altoDesde = 0;
    const prev = this.ema;
    this.ema += 0.6 * (y - this.ema);
    if (this.pt !== null && t > this.pt) {
      const vel = (prev - this.ema) / scale / ((t - this.pt) / 1e3);
      this.v = 0.5 * this.v + 0.5 * vel;
    }
    this.pt = t;
    const h = (this.base - this.ema) / scale;
    if (this.state === "ground") {
      if (!this.armed) {
        this.lg = Math.min(this.lg, h);
        if (h < this.up * 0.8 || h - this.lg > this.up * 0.6) this.armed = true;
      }
      if (this.armed) this.base += (this.ema > this.base ? 0.3 : 3e-3) * (this.ema - this.base);
      if (this.armed && h > this.up && this.v > 0.2 && t - this.lastTake > this.minGap) {
        this.decolar(t, h);
      }
    } else {
      if (h >= this.peak) {
        this.peak = h;
        this.low = h;
      } else this.low = Math.min(this.low, h);
      const pousou = h < Math.max(this.down, this.peak * 0.45);
      const subiuDeNovo = this.low < this.peak * 0.6 && h - this.low > this.peak * 0.5 && this.v > 0.2 && t - this.lastTake > this.minGap;
      if (pousou || subiuDeNovo) {
        this.state = "ground";
        this.lastLand = t;
        this.armed = false;
        this.lg = h;
        if (this.peak >= this.up) {
          this.count++;
          jumped = true;
        }
        if (subiuDeNovo && h > this.up) this.decolar(t, h);
      }
    }
    this.h = h;
    return { jumped, count: this.count, state: this.state, h };
  }
};
var MET_PULO = 10;
var kcal = (seg, kg) => MET_PULO * kg * (seg / 3600);
var COMIDAS = [
  // kcal aproximadas por unidade
  { e: "\u{1F347}", s: "uva", p: "uvas", k: 3, v: "comer" },
  { e: "\u{1F353}", s: "morango", p: "morangos", k: 5, v: "comer" },
  { e: "\u{1F36A}", s: "biscoito", p: "biscoitos", k: 22, v: "comer" },
  { e: "\u{1F35E}", s: "fatia de p\xE3o", p: "fatias de p\xE3o", k: 65, v: "comer" },
  { e: "\u{1F36B}", s: "brigadeiro", p: "brigadeiros", k: 70, v: "comer" },
  { e: "\u{1F34C}", s: "banana", p: "bananas", k: 90, v: "comer" },
  { e: "\u{1F9C0}", s: "p\xE3o de queijo", p: "p\xE3es de queijo", k: 95, v: "comer" },
  { e: "\u{1F964}", s: "lata de refrigerante", p: "latas de refrigerante", k: 140, v: "tomar" },
  { e: "\u{1F357}", s: "coxinha", p: "coxinhas", k: 250, v: "comer" },
  { e: "\u{1F355}", s: "fatia de pizza", p: "fatias de pizza", k: 270, v: "comer" },
  { e: "\u{1F354}", s: "hamb\xFArguer", p: "hamb\xFArgueres", k: 500, v: "comer" }
];
var COMIDAS_EN = [
  // kcal aproximadas por unidade (versão em inglês)
  { e: "\u{1F347}", s: "grape", p: "grapes", k: 3, v: "eat" },
  { e: "\u{1F353}", s: "strawberry", p: "strawberries", k: 5, v: "eat" },
  { e: "\u{1F36A}", s: "cookie", p: "cookies", k: 50, v: "eat" },
  { e: "\u{1F35E}", s: "slice of bread", p: "slices of bread", k: 65, v: "eat" },
  { e: "\u{1F34C}", s: "banana", p: "bananas", k: 90, v: "eat" },
  { e: "\u{1F369}", s: "donut", p: "donuts", k: 250, v: "eat" },
  { e: "\u{1F964}", s: "can of soda", p: "cans of soda", k: 140, v: "drink" },
  { e: "\u{1F355}", s: "slice of pizza", p: "slices of pizza", k: 285, v: "eat" },
  { e: "\u{1F354}", s: "cheeseburger", p: "cheeseburgers", k: 300, v: "eat" }
].sort((a, b) => a.k - b.k);
function comida(k) {
  if (!(k >= 1.5)) return null;
  const lista = LANG === "en" ? COMIDAS_EN : COMIDAS;
  let f = lista[0];
  for (const c of lista) if (k >= c.k) f = c;
  const n = Math.max(1, Math.round(k / f.k)), nome = n === 1 ? f.s : f.p;
  const texto = LANG === "en" ? `That's ${n} ${nome}!` : `D\xE1 para ${f.v} ${n} ${nome}!`;
  return { emoji: f.e, n, nome, verbo: f.v, texto };
}
var PREMIOS = { 50: ["\u{1F949}", t("Medalha de Bronze")], 100: ["\u{1F948}", t("Medalha de Prata")], 200: ["\u{1F947}", t("Medalha de Ouro")], 300: ["\u{1F3C6}", t("Trof\xE9u")], 500: ["\u{1F48E}", t("Diamante")], 1e3: ["\u{1F451}", t("Coroa de Lenda")] };
var premio = (n) => PREMIOS[n] ? { emoji: PREMIOS[n][0], nome: PREMIOS[n][1] } : { emoji: "\u2B50", nome: t("+1 estrela") };
function ritmoDe(temposMs) {
  const iv = [];
  for (let i = 1; i < temposMs.length; i++) {
    const d = (temposMs[i] - temposMs[i - 1]) / 1e3;
    if (d > 0 && d < 1.5) iv.push(d);
  }
  if (iv.length < 10) return null;
  const m = iv.reduce((a, b) => a + b, 0) / iv.length, sd = Math.sqrt(iv.reduce((a, b) => a + (b - m) ** 2, 0) / iv.length);
  return { estavel: Math.max(0, Math.round(100 - sd / m * 100)), cadencia: Math.round(60 / m) };
}

export { JumpCounter, MET_PULO, kcal, COMIDAS, comida, PREMIOS, premio, ritmoDe };
