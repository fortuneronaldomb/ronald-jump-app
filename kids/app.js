/* ARQUIVO GERADO por "node kids/montar.mjs". Não edite aqui: edite os arquivos em kids/src/. */

// kids/src/progresso.js
var CHAVE = "kids.dados";
var PADRAO = { apelido: "", sal: "", senha: "", aceite: null, limite: 1, agua: true, som: true, bichos: [], dias: {} };
function ler() {
  try {
    return { ...PADRAO, ...JSON.parse(localStorage.getItem(CHAVE) || "{}") };
  } catch {
    return { ...PADRAO };
  }
}
var dados = ler();
function salvar() {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(dados));
    return true;
  } catch {
    return false;
  }
}
function apagarTudo() {
  try {
    localStorage.removeItem(CHAVE);
  } catch {
  }
}
function dia(d = /* @__PURE__ */ new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
var hoje = () => dados.dias[dia()] || { pulos: 0, missoes: 0 };
var acabouPorHoje = () => hoje().missoes >= dados.limite || hoje().pulos >= dados.limite * 100;
function somar(pulos, missoes) {
  const h = hoje();
  dados.dias[dia()] = { pulos: h.pulos + pulos, missoes: h.missoes + missoes };
  const antigos = Object.keys(dados.dias).sort().slice(0, -31);
  for (const k of antigos) delete dados.dias[k];
  salvar();
}
function semana() {
  return Array.from({ length: 7 }, (_, i) => {
    const d = /* @__PURE__ */ new Date();
    d.setDate(d.getDate() - 6 + i);
    return { letra: "DSTQQSS"[d.getDay()], pulos: (dados.dias[dia(d)] || {}).pulos || 0 };
  });
}
async function cifrar(senha, sal) {
  const b2 = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(sal + ":" + senha));
  return [...new Uint8Array(b2)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
async function criarSenha(senha) {
  dados.sal = [...crypto.getRandomValues(new Uint8Array(12))].map((x) => x.toString(16).padStart(2, "0")).join("");
  dados.senha = await cifrar(senha, dados.sal);
}
var senhaCerta = async (senha) => await cifrar(senha, dados.sal) === dados.senha;

// kids/src/registro.js
var URL_ACEITE = document.querySelector('meta[name="servidor-aceite"]').content;
var LETRAS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
var CHAVE_RETIRAR = "kids.retirar";
function novoCodigo() {
  const l = [...crypto.getRandomValues(new Uint8Array(12))].map((x) => LETRAS[x % 32]).join("");
  return `RJK-${l.slice(0, 4)}-${l.slice(4, 8)}-${l.slice(8)}`;
}
async function enviar(caminho, corpo) {
  try {
    const r = await fetch(URL_ACEITE + caminho, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(corpo),
      credentials: "omit",
      keepalive: true,
      signal: AbortSignal.timeout(2e4)
    });
    return { fim: r.status < 500 && r.status !== 429 && r.status !== 409, ok: r.ok };
  } catch {
    return { fim: false, ok: false };
  }
}
function pendentes() {
  try {
    return JSON.parse(localStorage.getItem(CHAVE_RETIRAR) || "[]");
  } catch {
    return [];
  }
}
function guardarPendentes(l) {
  try {
    if (l.length) localStorage.setItem(CHAVE_RETIRAR, JSON.stringify(l));
    else localStorage.removeItem(CHAVE_RETIRAR);
  } catch {
  }
}
function retirar(codigo) {
  if (codigo) guardarPendentes([...pendentes(), codigo]);
}
var enviando = null;
function sincronizar() {
  enviando = enviando || (async () => {
    for (const codigo of pendentes()) {
      if ((await enviar("/api/kids/retirar", { codigo })).fim) guardarPendentes(pendentes().filter((x) => x !== codigo));
    }
    const a = dados.aceite;
    if (a && a.codigo && !a.registro) {
      const r = await enviar("/api/kids/aceite", { codigo: a.codigo, versao: a.versao, em: a.em });
      if (r.fim && dados.aceite === a) {
        a.registro = r.ok ? "feito" : "recusado";
        salvar();
      }
    }
  })().finally(() => {
    enviando = null;
  });
  return enviando;
}

// src/i18n.js
var CHAVE2 = "rj.lang";
function escolher() {
  try {
    const q = new URLSearchParams(location.search).get("lang");
    if (q === "en" || q === "pt") localStorage.setItem(CHAVE2, q);
  } catch {
  }
  let salvo = "";
  try {
    salvo = localStorage.getItem(CHAVE2) || "";
  } catch {
  }
  if (salvo === "en" || salvo === "pt") return salvo;
  const l = navigator.languages && navigator.languages[0] || navigator.language || "pt";
  return /^pt\b/i.test(l) ? "pt" : "en";
}
var LANG = escolher();

// src/jump-counter.js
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
  decolar(t2, h) {
    this.state = "air";
    this.peak = h;
    this.low = h;
    if (this.lastTake > 0) this.period = Math.min(1500, Math.max(250, t2 - this.lastTake));
    this.lastTake = t2;
  }
  update(y, scale, t2) {
    let jumped = false;
    if (!(scale > 0)) return { jumped, count: this.count, state: this.state, h: this.h };
    if (this.ema === null) {
      this.ema = y;
      this.base = y;
    }
    if (this.pt !== null && t2 - this.pt > 800) {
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
      return this.update(y, scale, t2);
    }
    if (Math.abs(y - this.ema) > 0.7 * scale && this.glitch < 3) {
      this.glitch++;
      return { jumped, count: this.count, state: this.state, h: this.h };
    }
    this.glitch = 0;
    if (this.state === "air" && t2 - this.lastTake > 1e3) {
      this.rebase();
      return this.update(y, scale, t2);
    }
    if (this.state === "ground" && (this.base - this.ema) / scale > this.up && Math.abs(this.v) < 0.2) {
      if (!this.altoDesde) this.altoDesde = t2;
      else if (t2 - this.altoDesde > 600) {
        this.rebase();
        return this.update(y, scale, t2);
      }
    } else this.altoDesde = 0;
    const prev = this.ema;
    this.ema += 0.6 * (y - this.ema);
    if (this.pt !== null && t2 > this.pt) {
      const vel = (prev - this.ema) / scale / ((t2 - this.pt) / 1e3);
      this.v = 0.5 * this.v + 0.5 * vel;
    }
    this.pt = t2;
    const h = (this.base - this.ema) / scale;
    if (this.state === "ground") {
      if (!this.armed) {
        this.lg = Math.min(this.lg, h);
        if (h < this.up * 0.8 || h - this.lg > this.up * 0.6) this.armed = true;
      }
      if (this.armed) this.base += (this.ema > this.base ? 0.3 : 3e-3) * (this.ema - this.base);
      if (this.armed && h > this.up && this.v > 0.2 && t2 - this.lastTake > this.minGap) {
        this.decolar(t2, h);
      }
    } else {
      if (h >= this.peak) {
        this.peak = h;
        this.low = h;
      } else this.low = Math.min(this.low, h);
      const pousou = h < Math.max(this.down, this.peak * 0.45);
      const subiuDeNovo = this.low < this.peak * 0.6 && h - this.low > this.peak * 0.5 && this.v > 0.2 && t2 - this.lastTake > this.minGap;
      if (pousou || subiuDeNovo) {
        this.state = "ground";
        this.lastLand = t2;
        this.armed = false;
        this.lg = h;
        if (this.peak >= this.up) {
          this.count++;
          jumped = true;
        }
        if (subiuDeNovo && h > this.up) this.decolar(t2, h);
      }
    }
    this.h = h;
    return { jumped, count: this.count, state: this.state, h };
  }
};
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
].sort((a, b2) => a.k - b2.k);

// kids/src/desenho.js
var TAU = Math.PI * 2;
var INK = "#14264a";
var W = 390;
var H = 700;
var BICHOS = [
  { id: "sapo", art: "o", nome: "Sapo Tibum", cor: "#5cc24a", cl: "#d8f5a8", ovo: "#9be27a", ceu: ["#8fe3f0", "#e4fbd8"], m: ["#7fcf8a", "#4fae62"], ch: "#3b9655", f: "Um sapo-touro salta cerca de 2 metros." },
  { id: "coelho", art: "a", nome: "Coelha Pipoca", cor: "#fff1f4", cl: "#ffc4d4", ovo: "#ffb3cb", ceu: ["#a5dcff", "#ffe6ef"], m: ["#b6e08a", "#8acb63"], ch: "#6cb84e", f: "O recorde de salto alto de um coelho \xE9 de quase 1 metro." },
  { id: "canguru", art: "o", nome: "Canguru Boing", cor: "#d98545", cl: "#ffdcae", ovo: "#ffb26b", ceu: ["#ffd08a", "#fff0c9"], m: ["#ec9a62", "#d8713e"], ch: "#c25a2e", f: "Um canguru passa de 9 metros em um s\xF3 salto." },
  { id: "golfinho", art: "o", nome: "Golfinho Pirueta", cor: "#3f9fe0", cl: "#dff3ff", ovo: "#7fd0ff", ceu: ["#7ad7f2", "#dffaff"], m: ["#4fc0dc", "#2a9fc6"], ch: "#f3d58f", f: "Um golfinho salta mais de 4 metros para fora da \xE1gua." },
  { id: "pulga", art: "a", nome: "Pulga Fa\xEDsca", cor: "#9a63d8", cl: "#e6d0ff", ovo: "#c79bff", ceu: ["#c8b6ff", "#ffe3f6"], m: ["#a58be8", "#7f66cf"], ch: "#6650b5", f: "Uma pulga salta dezenas de vezes o pr\xF3prio tamanho." },
  { id: "gato", art: "o", nome: "Gato Mola", cor: "#566079", cl: "#cfd6e6", ovo: "#9fb0d6", ceu: ["#ffb99a", "#ffe9c7"], m: ["#8a9bd0", "#6577b4"], ch: "#4a5b98", f: "O gato gira no ar para cair de p\xE9." }
];
var el = (c2, x, y, a, b2, cor, r = 0) => {
  c2.fillStyle = cor;
  c2.beginPath();
  c2.ellipse(x, y, a, b2, r, 0, TAU);
  c2.fill();
};
var forma = (c2, cor, f) => {
  c2.fillStyle = cor;
  c2.beginPath();
  f(c2);
  c2.fill();
};
var risco = (c2, cor, w, f) => {
  c2.strokeStyle = cor;
  c2.lineWidth = w;
  c2.lineCap = c2.lineJoin = "round";
  c2.beginPath();
  f(c2);
  c2.stroke();
};
var arred = (c2, x, y, w, h, r, cor) => forma(c2, cor, () => c2.roundRect(x, y, w, h, r));
function bola(c2, x, y, a, b2, cor) {
  c2.save();
  c2.beginPath();
  c2.ellipse(x, y, a, b2, 0, 0, TAU);
  c2.clip();
  c2.fillStyle = cor;
  c2.fillRect(x - a, y - b2, a * 2, b2 * 2);
  c2.fillStyle = "rgba(20,38,74,.14)";
  c2.beginPath();
  c2.rect(x - a, y - b2, a * 2, b2 * 2);
  c2.ellipse(x - a * 0.22, y - b2 * 0.18, a * 1.02, b2 * 1.02, 0, 0, TAU);
  c2.fill("evenodd");
  el(c2, x - a * 0.45, y - b2 * 0.58, a * 0.2, b2 * 0.11, "rgba(255,255,255,.45)", -0.5);
  c2.restore();
}
var olho = (c2, x, y, r) => {
  el(c2, x, y, r, r * 1.15, INK);
  el(c2, x - r * 0.3, y - r * 0.4, r * 0.38, r * 0.38, "#fff");
};
function orelhas(c2, b2) {
  const k = b2.cor, l = b2.cl;
  if (b2.id === "sapo") for (const s of [-1, 1]) {
    bola(c2, s * 20, -32, 15, 15, k);
    el(c2, s * 20, -33, 10, 10, "#fff");
    olho(c2, s * 20, -32, 6);
  }
  if (b2.id === "coelho") for (const s of [-1, 1]) {
    c2.save();
    c2.translate(s * 16, -28);
    c2.rotate(s * 0.2);
    el(c2, 0, -28, 11, 34, k);
    el(c2, 0, -26, 5.5, 24, l);
    c2.restore();
  }
  if (b2.id === "canguru") for (const s of [-1, 1]) {
    c2.save();
    c2.translate(s * 21, -26);
    c2.rotate(s * 0.45);
    el(c2, 0, -17, 10, 22, k);
    el(c2, 0, -15, 5, 14, l);
    c2.restore();
  }
  if (b2.id === "golfinho") forma(c2, k, () => {
    c2.moveTo(-16, -30);
    c2.quadraticCurveTo(-6, -62, 22, -66);
    c2.quadraticCurveTo(10, -48, 18, -28);
  });
  if (b2.id === "pulga") for (const s of [-1, 1]) {
    risco(c2, k, 5, () => {
      c2.moveTo(s * 12, -30);
      c2.quadraticCurveTo(s * 14, -54, s * 28, -58);
    });
    el(c2, s * 29, -59, 7, 7, "#ffd43b");
  }
  if (b2.id === "gato") for (const s of [-1, 1]) {
    forma(c2, k, () => {
      c2.moveTo(s * 4, -31);
      c2.lineTo(s * 29, -60);
      c2.lineTo(s * 36, -14);
    });
    forma(c2, "#ffb3cb", () => {
      c2.moveTo(s * 14, -32);
      c2.lineTo(s * 27, -49);
      c2.lineTo(s * 30, -24);
    });
  }
}
function bicho(c2, b2, x, y, e = 1, ar = 0) {
  const k = b2.cor, l = b2.cl;
  c2.save();
  c2.translate(x, y);
  c2.scale(e * (1 - ar * 0.06), e * (1 + ar * 0.08));
  if (b2.id === "canguru") risco(c2, k, 16, () => {
    c2.moveTo(16, -18);
    c2.quadraticCurveTo(58, -4, 62, -30);
  });
  if (b2.id === "gato") risco(c2, k, 11, () => {
    c2.moveTo(22, -22);
    c2.bezierCurveTo(62, -18, 40, -62, 60, -72);
  });
  if (b2.id === "golfinho") {
    forma(c2, k, () => {
      c2.moveTo(0, -26);
      c2.quadraticCurveTo(-40, -10, -36, 2);
      c2.quadraticCurveTo(-14, -4, 0, -8);
      c2.quadraticCurveTo(14, -4, 36, 2);
      c2.quadraticCurveTo(40, -10, 0, -26);
    });
  } else if (b2.id === "pulga") for (const s of [-1, 1]) risco(c2, INK, 5, () => {
    c2.moveTo(s * 14, -22);
    for (let i = 1; i < 5; i++) c2.lineTo(s * (14 + (i % 2 ? 9 : -4)), -22 + i * (5 + ar * 2));
  });
  else for (const s of [-1, 1]) el(c2, s * 18, -5 + ar * 4, b2.id === "canguru" ? 20 : 16, 8, b2.id === "coelho" ? "#ffd9e2" : k);
  for (const s of [-1, 1]) {
    c2.save();
    c2.translate(s * 28, -46);
    c2.rotate(s * (-0.5 - ar * 1.1));
    el(c2, 0, 12, 8, 18, k);
    c2.restore();
  }
  bola(c2, 0, -36, 32, 33, k);
  el(c2, 0, -32, 20, 23, l);
  if (b2.id === "canguru") risco(c2, "#b9652f", 3, () => c2.arc(0, -34, 14, 0.15, Math.PI - 0.15));
  c2.translate(0, -86);
  orelhas(c2, b2);
  bola(c2, 0, 0, 38, 33, k);
  if (b2.id === "golfinho") {
    bola(c2, 0, 13, 19, 10, k);
    olho(c2, -19, -3, 6);
    olho(c2, 19, -3, 6);
    risco(c2, INK, 3, () => {
      c2.moveTo(-13, 15);
      c2.quadraticCurveTo(0, 23, 13, 15);
    });
  } else if (b2.id === "sapo") {
    risco(c2, INK, 3.5, () => {
      c2.moveTo(-22, 4);
      c2.quadraticCurveTo(0, 24, 22, 4);
    });
    el(c2, -4, -6, 2, 2, INK);
    el(c2, 4, -6, 2, 2, INK);
  } else {
    olho(c2, -15, -3, 7);
    olho(c2, 15, -3, 7);
    el(c2, 0, 8, 5, 3.6, b2.id === "gato" ? "#ffb3cb" : INK);
    risco(c2, INK, 3, () => {
      c2.moveTo(-9, 14);
      c2.quadraticCurveTo(-4, 20, 0, 13);
      c2.quadraticCurveTo(4, 20, 9, 14);
    });
    if (b2.id === "gato") for (const s of [-1, 1]) for (const d of [-3, 4]) risco(c2, "#fff", 2, () => {
      c2.moveTo(s * 24, 9 + d / 2);
      c2.lineTo(s * 46, 7 + d * 2);
    });
    if (b2.id === "coelho") arred(c2, -4, 17, 8, 8, 2, "#fff");
  }
  el(c2, -26, 10, 6, 4, "rgba(255,110,130,.5)");
  el(c2, 26, 10, 6, 4, "rgba(255,110,130,.5)");
  c2.restore();
}
function ovo(c2, b2, x, y, e = 1, fase2 = 0, bal = 0) {
  c2.save();
  c2.translate(x, y);
  c2.scale(e, e);
  c2.rotate(bal);
  const cam = () => {
    c2.moveTo(0, -112);
    c2.bezierCurveTo(34, -112, 46, -62, 46, -44);
    c2.bezierCurveTo(46, -14, 26, 0, 0, 0);
    c2.bezierCurveTo(-26, 0, -46, -14, -46, -44);
    c2.bezierCurveTo(-46, -62, -34, -112, 0, -112);
  };
  c2.save();
  c2.beginPath();
  cam();
  c2.clip();
  c2.fillStyle = b2.ovo;
  c2.fillRect(-60, -120, 120, 130);
  for (const [a, d, r] of [[-26, -30, 11], [18, -20, 13], [28, -58, 8], [-14, -84, 8]]) el(c2, a, d, r, r * 1.1, "rgba(255,255,255,.55)");
  c2.fillStyle = "rgba(20,38,74,.14)";
  c2.beginPath();
  c2.rect(-60, -130, 120, 140);
  c2.ellipse(-11, -62, 48, 62, 0, 0, TAU);
  c2.fill("evenodd");
  el(c2, -20, -90, 6, 12, "rgba(255,255,255,.7)", 0.5);
  if (fase2) {
    forma(c2, INK, () => {
      c2.moveTo(-50, -62);
      [[-32, -74], [-18, -60], [0, -76], [16, -60], [32, -74], [50, -62], [50, -44], [32, -54], [16, -40], [0, -54], [-18, -40], [-32, -54], [-50, -44]].forEach((p) => c2.lineTo(...p));
    });
    olho2(c2, -13, -57);
    olho2(c2, 13, -57);
  }
  c2.restore();
  c2.restore();
}
var olho2 = (c2, x, y) => {
  el(c2, x, y, 8, 8, "#fff");
  el(c2, x, y, 4.5, 5, INK);
};
var nuvem = (c2, x, y, e) => {
  for (const [a, b2, r] of [[-26, 4, 16], [0, -6, 24], [26, 4, 17]]) el(c2, x + a * e, y + b2 * e, r * e, r * e, "#fff");
  arred(c2, x - 40 * e, y + 4 * e, 82 * e, 16 * e, 8 * e, "#fff");
};
var estrela = (c2, x, y, r, cor, g = 0) => forma(c2, cor, () => {
  for (let i = 0; i < 10; i++) {
    const a = g - Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r;
    c2.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
});
function mundo(c2, b2, sobe) {
  const g = c2.createLinearGradient(0, -900 + sobe, 0, 520 + sobe);
  g.addColorStop(0, "#12204a");
  g.addColorStop(0.42, "#3a4fa8");
  g.addColorStop(0.7, b2.ceu[0]);
  g.addColorStop(1, b2.ceu[1]);
  c2.fillStyle = g;
  c2.fillRect(-300, -300, W + 600, H + 600);
  c2.save();
  c2.translate(0, sobe);
  if (sobe > 60) {
    for (let i = 0; i < 46; i++) estrela(c2, (Math.sin(i * 127.1) * 43758.5 % 1 + 1) / 2 * W, -880 + (Math.sin(i * 311.7) * 24634.6 % 1 + 1) / 2 * 640, 2 + i % 4, "#fff6c9");
    bola(c2, 300, -520, 54, 54, "#fff3c4");
    el(c2, 284, -534, 10, 9, "#e8d690");
    el(c2, 318, -506, 13, 12, "#e8d690");
    el(c2, 290, -498, 6, 6, "#e8d690");
  }
  el(c2, 330, 262, 34, 34, "#ffd43b");
  nuvem(c2, 70, 300, 0.9);
  nuvem(c2, 250, 346, 0.6);
  const mar = b2.id === "golfinho";
  if (mar) {
    c2.fillStyle = b2.m[0];
    c2.fillRect(0, 420, W, 300);
    c2.fillStyle = b2.m[1];
    c2.fillRect(0, 470, W, 300);
    for (let i = 0; i < 9; i++) risco(c2, "rgba(255,255,255,.6)", 3, () => {
      const x = i * 83 % W, y = 436 + i * 29 % 80;
      c2.moveTo(x, y);
      c2.quadraticCurveTo(x + 12, y - 8, x + 24, y);
    });
  } else if (b2.id === "canguru") {
    forma(c2, b2.m[0], () => {
      c2.moveTo(-10, 580);
      c2.lineTo(30, 430);
      c2.quadraticCurveTo(90, 408, 150, 430);
      c2.lineTo(190, 580);
    });
    forma(c2, b2.m[1], () => {
      c2.moveTo(180, 600);
      c2.lineTo(240, 460);
      c2.quadraticCurveTo(310, 440, 400, 455);
      c2.lineTo(400, 600);
    });
  } else {
    el(c2, 70, 600, 220, 170, b2.m[0]);
    el(c2, 340, 620, 230, 150, b2.m[1]);
    c2.fillStyle = b2.m[1];
    c2.fillRect(W, 480, 300, 300);
  }
  forma(c2, b2.ch, () => {
    c2.moveTo(-200, 560);
    c2.quadraticCurveTo(195, 512, W + 200, 560);
    c2.lineTo(W + 200, H + sobe);
    c2.lineTo(-200, H + sobe);
  });
  if (b2.id === "sapo") {
    el(c2, 200, 690, 190, 46, "#5cc8e0");
    el(c2, 60, 690, 30, 10, "#8ae07a");
  }
  for (let i = 0; i < 8; i++) {
    const x = (i * 61 + 14) % W, y = 572 + i * 37 % 50;
    if (mar) estrela(c2, x, y + 8, 6, "#ff9d6b");
    else if (b2.id === "canguru") el(c2, x, y, 7, 4, "#a54a24");
    else {
      for (let j = 0; j < 5; j++) el(c2, x + Math.cos(j * TAU / 5) * 5, y + Math.sin(j * TAU / 5) * 5, 4, 4, "#fff");
      el(c2, x, y, 3.5, 3.5, "#ffd43b");
    }
  }
  c2.restore();
}

// kids/src/camera.js
var detector = null;
var carregando = null;
var aparelho = "GPU";
var stream = null;
var erros = 0;
var video = document.createElement("video");
video.playsInline = true;
video.muted = true;
async function criar(delegate) {
  const { FilesetResolver, PoseLandmarker } = await import("/vendor/mediapipe/vision_bundle.mjs");
  const arquivos = await FilesetResolver.forVisionTasks("/vendor/mediapipe/wasm");
  const d = await PoseLandmarker.createFromOptions(arquivos, {
    baseOptions: { modelAssetPath: "/modelo/pose_landmarker_lite.task", delegate },
    runningMode: "VIDEO",
    numPoses: 1,
    minPoseDetectionConfidence: 0.4,
    minPosePresenceConfidence: 0.4,
    minTrackingConfidence: 0.5
  });
  aparelho = delegate;
  return d;
}
async function carregar() {
  if (detector) return;
  carregando = carregando || criar(aparelho).catch(() => criar("CPU"));
  try {
    detector = await carregando;
  } finally {
    carregando = null;
  }
}
async function ligar() {
  desligar();
  stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
  video.srcObject = stream;
  await video.play();
}
function desligar() {
  if (stream) for (const t2 of stream.getTracks()) t2.stop();
  stream = null;
  video.srcObject = null;
}
var viva = () => !!stream && stream.getVideoTracks().some((t2) => t2.readyState === "live");
function trocarParaCPU() {
  aparelho = "CPU";
  erros = 0;
  try {
    detector.close();
  } catch {
  }
  detector = null;
  carregar().catch(() => {
  });
}
var medidas = [];
function detectar(agora) {
  if (!detector) return null;
  try {
    const t2 = performance.now(), r = detector.detectForVideo(video, agora);
    erros = 0;
    if (aparelho === "GPU" && medidas.length < 14) {
      medidas.push(performance.now() - t2);
      if (medidas.length === 14 && medidas.slice(6).sort((x, y) => x - y)[4] > 120) trocarParaCPU();
    }
    return r.landmarks && r.landmarks[0] || null;
  } catch {
    if (++erros >= 15 && aparelho === "GPU") trocarParaCPU();
    return null;
  }
}

// kids/src/jogo.js
var $ = (i) => document.getElementById(i);
var TAU2 = Math.PI * 2;
var calmo = matchMedia("(prefers-reduced-motion:reduce)").matches;
var META = 100;
var VERSAO_TERMO = "kids-1.2";
var OMBRO_E = 11;
var OMBRO_D = 12;
var QUADRIL_E = 23;
var QUADRIL_D = 24;
var ORELHA_E = 7;
var ORELHA_D = 8;
var ac = null;
function nota(f, d = 0.12, q = 0) {
  if (!dados.som || !ac) return;
  const o = ac.createOscillator(), g = ac.createGain(), t2 = ac.currentTime + q;
  o.type = "triangle";
  o.frequency.setValueAtTime(f, t2);
  o.frequency.exponentialRampToValueAtTime(f * 1.25, t2 + d);
  g.gain.setValueAtTime(0.2, t2);
  g.gain.exponentialRampToValueAtTime(1e-3, t2 + d);
  o.connect(g).connect(ac.destination);
  o.start(t2);
  o.stop(t2 + d);
}
function ligarSom() {
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    ac.resume();
  } catch {
  }
}
var festa = () => [523, 659, 784, 1047].forEach((f, i) => nota(f, 0.22, i * 0.09));
var TELAS = ["tAceite", "tAmigos", "tSenha", "tPais", "tJogo"];
function abrir(id) {
  for (const t2 of TELAS) $(t2).hidden = t2 !== id;
  scrollTo(0, 0);
  if (id === "tAmigos") mostrarAmigos();
  if (id === "tPais") mostrarPais();
  if (id === "tSenha") {
    $("pSenha").value = "";
    $("senhaErro").textContent = "";
    $("pSenha").focus();
  }
}
function mostrarAmigos(aviso2 = "") {
  const parou = acabouPorHoje();
  $("oi").textContent = parou ? `At\xE9 amanh\xE3, ${dados.apelido}!` : `Oi, ${dados.apelido}! Quem vai pular com voc\xEA?`;
  $("amigosTxt").textContent = aviso2 || (parou ? "As miss\xF5es de hoje acabaram. Seus amigos foram descansar." : "Escolha um ovo. Com 30 pulos o bicho nasce.");
  $("ovos").replaceChildren(...BICHOS.map((b2) => {
    const nasceu = dados.bichos.includes(b2.id), bt = document.createElement("button"), k = document.createElement("canvas");
    bt.type = "button";
    bt.dataset.bicho = b2.id;
    bt.disabled = parou;
    k.width = 300;
    k.height = 260;
    const nome = document.createElement("b"), txt = document.createElement("small");
    nome.textContent = b2.nome;
    txt.textContent = nasceu ? b2.f : "Nasce com 30 pulos";
    bt.append(k, nome, txt);
    bt.onclick = () => jogar(b2);
    const c2 = k.getContext("2d");
    c2.scale(2, 2);
    if (nasceu) {
      el(c2, 75, 122, 38, 6, "rgba(20,38,74,.15)");
      bicho(c2, b2, 75, 122, b2.id === "coelho" ? 0.68 : 0.8);
    } else noOvo(c2, b2);
    return bt;
  }));
}
function noOvo(c2, b2) {
  c2.save();
  c2.beginPath();
  c2.rect(0, 0, 150, 84);
  c2.clip();
  bicho(c2, b2, 75, 128, b2.id === "coelho" ? 0.71 : 0.82);
  c2.restore();
  c2.save();
  c2.beginPath();
  c2.moveTo(0, 130);
  for (const p of [[0, 86], [36, 86], [47, 76], [58, 88], [69, 76], [80, 88], [91, 76], [102, 88], [113, 80], [150, 86], [150, 130]]) c2.lineTo(...p);
  c2.clip();
  ovo(c2, b2, 75, 125, 0.96);
  c2.restore();
}
function mostrarPais() {
  for (const b2 of $("limite").children) b2.setAttribute("aria-checked", +b2.dataset.v === dados.limite);
  $("oAgua").checked = dados.agua;
  $("oSom").checked = dados.som;
  $("apagar").textContent = "Retirar e apagar tudo";
  $("oApelido").value = dados.apelido;
  $("oAceite").textContent = `Autorizado em ${new Date(dados.aceite.em).toLocaleString("pt-BR")}, termo vers\xE3o ${dados.aceite.versao}.`;
  $("oCodigo").textContent = dados.aceite.codigo;
  const s = semana(), max = Math.max(100, ...s.map((d) => d.pulos));
  $("dias").replaceChildren(...s.map((d) => {
    const x = document.createElement("div"), i = document.createElement("i");
    i.style.height = Math.round(d.pulos / max * 80) + "px";
    x.append(String(d.pulos), i, d.letra);
    return x;
  }));
}
$("fAceite").onsubmit = async (ev) => {
  ev.preventDefault();
  const apelido = $("cApelido").value.trim();
  if (!apelido) return $("cApelido").focus();
  if (dados.senha && !await senhaCerta($("cSenha").value)) {
    $("naoTxt").textContent = "Use a senha dos pais que voc\xEA j\xE1 criou.";
    return;
  }
  dados.apelido = apelido;
  if (!dados.senha) await criarSenha($("cSenha").value);
  dados.aceite = { em: (/* @__PURE__ */ new Date()).toISOString(), versao: VERSAO_TERMO, codigo: novoCodigo() };
  salvar();
  sincronizar();
  ev.target.reset();
  abrir("tAmigos");
};
var tentativas = 0;
var esperaAte = 0;
$("fSenha").onsubmit = async (ev) => {
  ev.preventDefault();
  if (Date.now() < esperaAte) {
    $("senhaErro").textContent = "Muitas tentativas. Espere um minuto.";
    return;
  }
  if (await senhaCerta($("pSenha").value)) {
    tentativas = 0;
    return abrir("tPais");
  }
  if (++tentativas >= 5) {
    tentativas = 0;
    esperaAte = Date.now() + 6e4;
  }
  $("senhaErro").textContent = "Senha errada.";
  $("pSenha").value = "";
};
$("irPais").onclick = () => abrir("tSenha");
document.querySelectorAll(".volta").forEach((b2) => {
  b2.onclick = () => abrir("tAmigos");
});
$("limite").onclick = (ev) => {
  const v = +ev.target.dataset.v;
  if (v) {
    dados.limite = v;
    salvar();
    mostrarPais();
  }
};
$("oAgua").onchange = (ev) => {
  dados.agua = ev.target.checked;
  salvar();
};
$("oSom").onchange = (ev) => {
  dados.som = ev.target.checked;
  salvar();
};
$("oApelido").onchange = (ev) => {
  const v = ev.target.value.trim();
  if (v) {
    dados.apelido = v;
    salvar();
  } else ev.target.value = dados.apelido;
};
$("agoraNao").onclick = () => {
  $("fAceite").reset();
  $("naoTxt").textContent = "Tudo bem. O Kids s\xF3 abre com a sua autoriza\xE7\xE3o.";
};
$("baixar").onclick = () => {
  const { sal, senha, ...visiveis } = dados, a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(visiveis, null, 2)], { type: "application/json" }));
  a.download = "ronald-jump-kids.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1e3);
};
$("apagar").onclick = async () => {
  if ($("apagar").textContent === "Retirar e apagar tudo") {
    $("apagar").textContent = "Tocar de novo para apagar";
    return;
  }
  retirar(dados.aceite.codigo);
  apagarTudo();
  dados.aceite = null;
  await Promise.race([sincronizar(), new Promise((ok) => setTimeout(ok, 3e3))]);
  location.reload();
};
var cv = $("cv");
var c = cv.getContext("2d");
var sessao = 0;
var b = BICHOS[0];
var fase = "";
var contador = null;
var n = 0;
var guardados = 0;
var pose = null;
var poseT = 0;
var ultimoVT = -1;
var proximaDet = 0;
var custoDet = 30;
var quadroT = 0;
var okDesde = 0;
var vistoT = 0;
var saltoT = -1e4;
var nasceuT = -1e4;
var giganteT = 0;
var modo = "";
var modoT = 0;
var confetes = [];
var trava = null;
var religando = false;
function aviso(txt, tipo = "") {
  if ($("msg").textContent !== txt) $("msg").textContent = txt;
  $("msg").className = tipo;
}
function faixa(txt) {
  const f = $("faixa");
  f.textContent = txt;
  f.classList.remove("v");
  void f.offsetWidth;
  f.classList.add("v");
}
function soltarConfete(q) {
  if (calmo) return;
  const w = innerWidth, h = innerHeight;
  for (let i = 0; i < q; i++) confetes.push({ x: w / 2, y: h * 0.45, vx: (Math.random() - 0.5) * w / 38, vy: -Math.random() * 11 - 2, g: Math.random() * 6, k: ["#ffd43b", "#ff7a2f", "#35c9d6", "#fff", "#ff6f9c"][i % 5], r: 6 + Math.random() * 8 });
}
function placar() {
  $("n").textContent = n;
  $("prog").style.width = n + "%";
  document.querySelectorAll(".trilha b").forEach((x) => {
    x.style.left = x.dataset.m + "%";
    x.classList.toggle("on", n >= +x.dataset.m);
  });
}
function faltam() {
  const alvo = [10, 30, 50, 100].find((a) => a > n), q = alvo - n;
  if (!alvo) return "";
  const para = { 10: "o ovo rachar", 30: "nascer", 50: "as orelhas", 100: "o salto gigante" }[alvo];
  return `${q === 1 ? "Falta 1 pulo" : `Faltam ${q} pulos`} para ${para}`;
}
async function jogar(escolhido) {
  if (acabouPorHoje()) return;
  const s = ++sessao;
  ligarSom();
  b = escolhido;
  contador = new JumpCounter({ up: 0.05 });
  n = guardados = 0;
  pose = null;
  ultimoVT = -1;
  okDesde = 0;
  modo = "";
  saltoT = nasceuT = -1e4;
  confetes = [];
  religando = false;
  fase = "carregando";
  $("fim").hidden = true;
  $("faixa").classList.remove("v");
  $("placar").hidden = false;
  abrir("tJogo");
  placar();
  aviso("Preparando a c\xE2mera\u2026");
  requestAnimationFrame(() => quadro(s));
  try {
    await ligar();
    if (s !== sessao) return;
    await carregar();
  } catch (e) {
    if (s !== sessao) return;
    sair();
    mostrarAmigos(e && e.name === "NotAllowedError" ? "A c\xE2mera est\xE1 bloqueada. Pe\xE7a para um adulto liberar a c\xE2mera nas configura\xE7\xF5es." : "N\xE3o consegui ligar a c\xE2mera. Chame um adulto e tente de novo.");
    return;
  }
  if (s !== sessao) return;
  quadroT = performance.now();
  fase = "posicao";
  try {
    trava = await navigator.wakeLock.request("screen");
  } catch {
  }
  if (s !== sessao) soltarTrava();
}
function soltarTrava() {
  if (trava) trava.release().catch(() => {
  });
  trava = null;
}
function guardar(missao = 0) {
  if (n > guardados || missao) somar(n - guardados, missao);
  guardados = n;
}
function sair() {
  guardar();
  sessao++;
  fase = "";
  desligar();
  soltarTrava();
  abrir("tAmigos");
}
$("sair").onclick = sair;
$("outro").onclick = sair;
function pulou(agora) {
  n++;
  saltoT = agora;
  nota([392, 440, 523, 587, 659][n % 5]);
  if (n === 10) {
    faixa("O ovo rachou!");
    soltarConfete(30);
    festa();
  }
  if (n === 30) {
    if (!dados.bichos.includes(b.id)) {
      dados.bichos.push(b.id);
      salvar();
    }
    nasceuT = agora;
    faixa(`Nasceu ${b.art} ${b.nome}!`);
    soltarConfete(80);
    festa();
  }
  if (n === 50) {
    faixa("Voc\xEA ganhou as orelhas!");
    soltarConfete(70);
    festa();
  }
  if (n === META) {
    guardar(1);
    fase = "gigante";
    giganteT = agora;
    $("placar").hidden = true;
    faixa("Salto gigante!");
    soltarConfete(90);
    for (let i = 0; i < 12; i++) nota(330 * 1.09 ** i, 0.2, i * 0.1);
  }
  placar();
}
function terminar() {
  fase = "fim";
  const parou = acabouPorHoje();
  $("fimP").textContent = (dados.agua ? "Beba \xE1gua e descanse." : "Hora de descansar.") + (parou ? " Seus amigos esperam voc\xEA amanh\xE3." : "");
  $("outro").textContent = parou ? "Ver meus amigos" : "Voltar para os amigos";
  $("fim").hidden = false;
  desligar();
  soltarTrava();
}
var visivel = (lm, i, min) => !!lm[i] && (lm[i].visibility ?? 1) > min;
function lerCorpo(lm, vw, vh) {
  const valendo = fase === "valendo", min = valendo ? 0.25 : 0.4;
  if (!lm) return { ok: false, dica: "Fique de frente para a c\xE2mera" };
  const ombros = visivel(lm, OMBRO_E, min) && visivel(lm, OMBRO_D, min), quadril = visivel(lm, QUADRIL_E, min) && visivel(lm, QUADRIL_D, min);
  if (!ombros) return { ok: false, dica: "Fique de frente para a c\xE2mera" };
  const a = lm[OMBRO_E], d = lm[OMBRO_D], larg = Math.hypot((a.x - d.x) * vw, (a.y - d.y) * vh) / vh;
  const borda = valendo ? 0.01 : 0.02, dentro = Math.min(a.x, d.x) > borda && Math.max(a.x, d.x) < 1 - borda;
  if (!dentro) return { ok: false, dica: "Venha para o meio da tela" };
  if (!valendo && (!quadril || larg > 0.42)) return { ok: false, dica: "D\xEA uns passos para tr\xE1s" };
  if (larg < 0.05) return { ok: false, dica: "Chegue mais perto" };
  const sy = (a.y + d.y) / 2;
  if (!quadril) return { ok: true, modo: "ombros", y: sy, escala: larg * 1.3 };
  const q = lm[QUADRIL_E], r = lm[QUADRIL_D], hy = (q.y + r.y) / 2;
  return { ok: true, modo: "tronco", y: (sy + hy) / 2, escala: Math.hypot((a.x + d.x - (q.x + r.x)) / 2 * vw, (sy - hy) * vh) / vh };
}
function acompanhar(corpo, agora) {
  if (fase === "posicao") {
    if (!corpo.ok) {
      okDesde = 0;
      aviso(corpo.dica, "fora");
      return;
    }
    okDesde = okDesde || agora;
    aviso("A\xED mesmo!", "pronto");
    if (agora - okDesde > 700) {
      fase = "valendo";
      modo = corpo.modo;
      contador.rebase();
      vistoT = agora;
      faixa("Pode pular!");
      nota(880, 0.3);
      aviso(faltam());
    }
    return;
  }
  if (!corpo.ok) {
    if (agora - vistoT > 350) aviso("Volte para a tela!", "fora");
    return;
  }
  vistoT = agora;
  if (corpo.modo !== modo) {
    modoT = modoT || agora;
    if (agora - modoT > 600) {
      modo = corpo.modo;
      modoT = 0;
      contador.rebase();
    }
  } else {
    modoT = 0;
    if (contador.update(corpo.y, corpo.escala, agora).jumped) pulou(agora);
  }
  if (fase === "valendo") aviso(faltam());
}
async function religar(s) {
  religando = true;
  aviso("Preparando a c\xE2mera\u2026");
  try {
    await ligar();
  } catch {
    if (s === sessao) {
      sair();
      mostrarAmigos("A c\xE2mera parou. Chame um adulto e tente de novo.");
    }
    return;
  }
  if (s !== sessao) return desligar();
  quadroT = performance.now();
  ultimoVT = -1;
  contador.rebase();
  religando = false;
}
function quadro(s) {
  if (s !== sessao) return;
  requestAnimationFrame(() => quadro(s));
  const agora = performance.now(), w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, 1.5);
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
  }
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const v = video, vw = v.videoWidth, vh = v.videoHeight, jogando = fase === "posicao" || fase === "valendo";
  if (jogando && !religando && !document.hidden) {
    if (vw && v.currentTime !== ultimoVT) {
      quadroT = agora;
      if (agora >= proximaDet) {
        ultimoVT = v.currentTime;
        const lm = detectar(agora);
        custoDet = custoDet * 0.8 + (performance.now() - agora) * 0.2;
        proximaDet = agora + Math.max(25, custoDet * 1.5);
        if (lm) {
          pose = lm;
          poseT = agora;
        }
        acompanhar(lerCorpo(lm, vw, vh), agora);
      }
    }
    if (!viva() || agora - quadroT > 2500) religar(s);
  }
  desenhar(agora, w, h, vw, vh);
}
function encaixe(w, h, vw, vh) {
  const e = Math.max(w / vw, h / vh), ox = (w - vw * e) / 2, oy = (h - vh * e) / 2;
  return { e, ox, oy, p: (q) => [w - (ox + q.x * vw * e), oy + q.y * vh * e] };
}
function desenharCamera(w, h, k, vw, vh) {
  c.save();
  c.translate(w, 0);
  c.scale(-1, 1);
  c.drawImage(video, k.ox, k.oy, vw * k.e, vh * k.e);
  c.restore();
}
function orelhasNaCabeca(k) {
  const e = k.p(pose[ORELHA_E]), d = k.p(pose[ORELHA_D]), larg = Math.hypot(e[0] - d[0], e[1] - d[1]);
  if (larg < 8) return;
  const [esq, dir] = e[0] < d[0] ? [e, d] : [d, e];
  c.save();
  c.translate((esq[0] + dir[0]) / 2, (esq[1] + dir[1]) / 2);
  c.rotate(Math.atan2(dir[1] - esq[1], dir[0] - esq[0]));
  c.scale(larg / 44, larg / 44);
  c.translate(0, -14);
  orelhas(c, b);
  c.restore();
}
function mundoNaTela(w, h, sobe) {
  const e = Math.max(w / W, h / H);
  c.save();
  c.translate((w - W * e) / 2, h - H * e);
  c.scale(e, e);
  mundo(c, b, sobe);
  c.restore();
}
function desenhar(agora, w, h, vw, vh) {
  const u = Math.min(w / 390, h / 700), chao = h - 26 * u;
  if (fase === "gigante" || fase === "fim") {
    const p = fase === "fim" ? 1 : Math.min(1, (agora - giganteT) / 4200), sobe = Math.sin(Math.PI * p) * 800;
    mundoNaTela(w, h, sobe);
    const y = h * 0.5 + Math.sin(agora / 260) * 6;
    if (fase === "gigante" && vw && pose) {
      const k = encaixe(w, h, vw, vh), [ax, ay] = k.p(pose[OMBRO_E]), [bx, by] = k.p(pose[OMBRO_D]);
      const larg = Math.max(30, Math.hypot(ax - bx, ay - by)), R = 88 * u, z = R / (larg * 1.25), cx = w * 0.36;
      c.save();
      c.beginPath();
      c.arc(cx, y, R, 0, TAU2);
      c.clip();
      c.translate(cx, y);
      c.scale(z, z);
      c.translate(-(ax + bx) / 2, -((ay + by) / 2 - larg * 0.35));
      desenharCamera(w, h, k, vw, vh);
      orelhasNaCabeca(k);
      c.restore();
      c.strokeStyle = "#fff";
      c.lineWidth = 10 * u;
      c.beginPath();
      c.arc(cx, y, R + 3 * u, 0, TAU2);
      c.stroke();
      bicho(c, b, w * 0.76, y + 80 * u, 1.05 * u, 1);
      if (p >= 1) terminar();
    } else {
      bicho(c, b, w / 2, h * 0.6, 1.5 * u, 0);
      if (fase === "gigante" && p >= 1) terminar();
    }
  } else {
    if (vw && !religando) {
      const k = encaixe(w, h, vw, vh);
      desenharCamera(w, h, k, vw, vh);
      if (n >= 50 && pose && agora - poseT < 600) orelhasNaCabeca(k);
    } else mundoNaTela(w, h, 0);
    const q = Math.min(1, (agora - saltoT) / 400), alt = q < 1 ? 4 * q * (1 - q) : 0, x = w - 62 * u;
    el(c, x, chao, (48 - alt * 12) * u, 8 * u, "rgba(20,38,74,.35)");
    if (n >= 30) {
      const g = Math.min(1, (agora - nasceuT) / 500), z = g < 1 ? 0.3 + g * 0.7 + Math.sin(g * Math.PI) * 0.3 : 1;
      bicho(c, b, x, chao - alt * 60 * u, 1.15 * u * z, alt);
    } else ovo(c, b, x, chao, 1.15 * u, n >= 10, q < 1 ? Math.sin(q * TAU2 * 1.5) * 0.13 * (1 - q) : 0);
  }
  confetes = confetes.filter((k) => k.y < h + 20);
  for (const k of confetes) {
    k.x += k.vx;
    k.y += k.vy;
    k.vy += 0.35;
    k.vx *= 0.985;
    k.g += 0.15;
    c.save();
    c.translate(k.x, k.y);
    c.rotate(k.g);
    c.fillStyle = k.k;
    c.fillRect(-k.r / 2, -k.r / 3, k.r, k.r * 0.66);
    c.restore();
  }
}
addEventListener("pagehide", () => guardar());
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    guardar();
    desligar();
  }
});
var autorizado = !!dados.aceite && dados.aceite.versao === VERSAO_TERMO;
$("cApelido").value = dados.apelido;
abrir(autorizado ? "tAmigos" : "tAceite");
sincronizar();
addEventListener("online", () => sincronizar());
if (autorizado) setTimeout(() => carregar().catch(() => {
}), 1500);
