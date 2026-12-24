// Contagem de agachamento, rosca de bíceps e flexão pela câmera.
// Cada exercício vira um número de "profundidade" (0 = posição inicial) e um ciclo
// conta 1 repetição quando a pessoa passa do ponto e VOLTA para a posição inicial.
// Pontos do corpo: MediaPipe Pose (x e y de 0 a 1; y cresce para baixo).
import { t } from "./i18n.js";
import { JumpCounter } from "./jump-counter.js";

const P = { nariz: 0, oE: 11, oD: 12, cE: 13, cD: 14, pE: 15, pD: 16, qE: 23, qD: 24, jE: 25, jD: 26, tE: 27, tD: 28 };
const VIS = 0.4, VIS_CONTANDO = 0.25;

export const EXERCICIOS = {
  agachamento: {
    nome: "Agachamento", um: "agachamento", varios: "agachamentos", met: 5,
    onde: "Apoie o celular em pé, com a câmera frontal, e fique de frente para ele, longe o bastante para aparecer o corpo inteiro, da cabeça aos pés.",
    dicas: ["Apoie o celular em pé, na altura do chão ou de uma cadeira, com a câmera da frente virada para você.", "Fique de frente para o celular, a uns 2 metros, com o corpo inteiro na tela, da cabeça aos pés.", "Fique em pé e parado até aparecer START. Depois desça e suba: conta quando você volta a ficar em pé."],
    ossos: [[P.oE, P.oD], [P.qE, P.qD], [P.oE, P.qE], [P.oD, P.qD], [P.qE, P.jE], [P.qD, P.jD], [P.jE, P.tE], [P.jD, P.tD]]
  },
  rosca: {
    nome: "Rosca de bíceps", um: "rosca", varios: "roscas", met: 3.5,
    onde: "Apoie o celular em pé, com a câmera frontal, e fique de frente para ele, com a cabeça, os braços e as mãos na tela.",
    dicas: ["Apoie o celular em pé numa mesa ou cadeira, com a câmera da frente virada para você.", "Fique de frente para o celular, com a cabeça, os cotovelos e as mãos na tela, mesmo com os braços esticados para baixo.", "Pode subir os dois braços juntos ou um de cada vez. Conta quando o braço volta a esticar."],
    ossos: [[P.oE, P.oD], [P.oE, P.cE], [P.cE, P.pE], [P.oD, P.cD], [P.cD, P.pD]]
  },
  flexao: {
    nome: "Flexão", um: "flexão", varios: "flexões", met: 3.8,
    onde: "Apoie o celular no chão, de frente para você, a cerca de 1 metro. Precisa aparecer a cabeça e os ombros.",
    dicas: ["Apoie o celular no chão, encostado na parede, com a câmera da frente virada para você.", "Fique na posição de flexão a cerca de 1 metro, com a cabeça e os ombros na tela, mesmo quando descer.", "Comece com os braços esticados. Conta quando você desce e volta a esticar os braços."],
    ossos: [[P.oE, P.oD], [P.oE, P.cE], [P.cE, P.pE], [P.oD, P.cD], [P.cD, P.pD]]
  },
  // reconhece sozinho pulo, agachamento e flexão no mesmo treino (salvo como treinos separados)
  misto: {
    nome: "Tudo junto", um: "repetição", varios: "repetições", met: 5,
    onde: "Pulo, agachamento e flexão no mesmo treino. Apoie o celular em pé no chão e fique de frente para ele, a uns 2 metros, com o corpo inteiro na tela.",
    dicas: ["Apoie o celular em pé no chão, encostado na parede, com a câmera da frente virada para você.", "Fique de frente para o celular, a uns 2 metros, com o corpo inteiro na tela, da cabeça aos pés.", "Pule, agache ou faça flexão: o app reconhece quando você troca. Faça a flexão de frente para o celular, no mesmo lugar."],
    ossos: [[P.oE, P.oD], [P.qE, P.qD], [P.oE, P.qE], [P.oD, P.qD], [P.qE, P.jE], [P.qD, P.jD], [P.jE, P.tE], [P.jD, P.tD], [P.oE, P.cE], [P.cE, P.pE], [P.oD, P.cD], [P.cD, P.pD]]
  }
};
export const exercicioValido = (ex) => Object.prototype.hasOwnProperty.call(EXERCICIOS, ex);
// "1 flexão", "12 flexões"
export const nomeReps = (ex, n) => t(n === 1 ? EXERCICIOS[ex].um : EXERCICIOS[ex].varios);

// passou: profundidade que vale a repetição; volta: abaixo disso está na posição inicial
class Ciclo {
  constructor({ passou, volta, minMs }) { Object.assign(this, { passou, volta, minMs }); this.zerar(); }
  zerar() { this.v = null; this.pt = 0; this.pronto = false; this.dentro = false; this.t0 = 0; this.tDentro = 0; }
  update(valor, agora) {
    if (this.v === null) this.v = valor;
    else this.v += (1 - Math.exp(-Math.max(1, agora - this.pt) / 60)) * (valor - this.v);
    this.pt = agora;
    if (this.v < this.volta) {
      const fez = this.dentro && agora - this.t0 >= this.minMs;
      this.dentro = false; this.pronto = true; this.t0 = agora;
      return fez;
    }
    if (this.pronto && !this.dentro && this.v > this.passou) this.entrar(agora);
    return false;
  }
  entrar(agora) { this.dentro = true; this.tDentro = agora; }
}

const LIMITES = {
  agachamento: { alta: 0.22, normal: 0.3, baixa: 0.42, volta: 0.12, minMs: 500 },
  rosca: { alta: 0.55, normal: 0.62, baixa: 0.72, volta: 0.28, minMs: 400 },
  flexao: { alta: 0.32, normal: 0.45, baixa: 0.6, volta: 0.18, minMs: 350 }
};

export class ContadorExercicio {
  constructor(ex, sens = "normal") {
    this.ex = ex; this.count = 0; this.nivel = 0; this.ultimo = 0; this.repT = -1e9;
    const l = LIMITES[ex], cfg = { passou: l[sens] || l.normal, volta: l.volta, minMs: l.minMs };
    this.ciclos = ex === "rosca" ? [new Ciclo(cfg), new Ciclo(cfg)] : [new Ciclo(cfg)];
    this.escala = [0, 0]; this.ref = null;
  }
  recomecar() { this.ciclos.forEach((c) => c.zerar()); this.ref = null; this.escala = [0, 0]; this.nivel = 0; }
  get fundo() { return this.ciclos.some((c) => c.dentro); } // já passou do ponto, falta voltar

  // Dá para contar com o que a câmera está vendo? (antes: mais exigente; contando: tolera falhas)
  posicao(lm, vw, vh, contando) {
    if (!lm) return { ok: false, msg: t("Procurando você… fique de frente para a câmera") };
    const min = contando ? VIS_CONTANDO : VIS, folga = contando ? 0.06 : 0;
    const ve = (i) => !!lm[i] && (lm[i].visibility ?? 1) > min && lm[i].x > -folga && lm[i].x < 1 + folga && lm[i].y > -folga && lm[i].y < 1 + folga;
    if (this.ex === "agachamento") {
      const perna = (q, j, p) => ve(q) && ve(j) && ve(p);
      return { ok: (ve(P.oE) || ve(P.oD)) && (perna(P.qE, P.jE, P.tE) || perna(P.qD, P.jD, P.tD)), msg: t("Afaste-se até aparecer o corpo inteiro, da cabeça aos pés") };
    }
    if (this.ex === "rosca") return { ok: [0, 1].some((b) => ve(P.oE + b) && ve(P.cE + b) && ve(P.pE + b)), msg: t("Mostre os braços: ombros, cotovelos e mãos na tela") };
    const largura = Math.abs(lm[P.oE].x - lm[P.oD].x) * vw / vh;
    // perto do chão o rosto pode encostar na borda: contando, bastam os ombros
    const ok = ve(P.oE) && ve(P.oD) && (contando || ve(P.nariz)) && largura > 0.08;
    return { ok, msg: ve(P.oE) && ve(P.oD) && largura <= 0.08 ? t("Chegue um pouco mais perto") : t("Fique de frente, com a cabeça e os ombros na tela") };
  }

  // Quadro em que o corpo sumiu. Na flexão é comum sumir lá embaixo, com o rosto colado no celular.
  sumiu(agora) {
    const c = this.ciclos[0];
    if (this.ex === "flexao" && c.pronto && !c.dentro && c.v > c.passou * 0.6 && agora - c.pt > 120 && agora - c.pt < 1500) c.entrar(agora);
  }

  // Devolve true quando completou uma repetição.
  update(lm, vw, vh, agora) {
    if (this.ultimo && agora - this.ultimo > 3000) this.recomecar();
    this.ultimo = agora;
    const fez = this[this.ex](lm, vw / vh, agora);
    if (fez) { this.count++; this.repT = agora; }
    this.nivel = Math.max(0, Math.min(1, Math.max(...this.ciclos.map((c) => c.dentro ? 1 : c.pronto ? (c.v - c.volta) / (c.passou - c.volta) : 0))));
    return fez;
  }

  agachamento(lm, prop, agora) {
    const c = this.ciclos[0], v = (i) => lm[i].visibility ?? 1;
    // de lado, uma perna esconde a outra: usa a(s) que a câmera vê
    const pernas = [[P.qE, P.tE], [P.qD, P.tD]].filter(([q, p]) => v(q) > VIS_CONTANDO && v(p) > VIS_CONTANDO);
    if (!pernas.length) return false;
    const altura = pernas.reduce((a, [q, p]) => a + lm[p].y - lm[q].y, 0) / pernas.length;
    const ombros = Math.hypot((lm[P.oE].x - lm[P.oD].x) * prop, lm[P.oE].y - lm[P.oD].y);
    if (!this.ref) { if (altura < 0.08) return false; this.ref = { altura, ombros }; }
    const r = this.ref;
    if (!c.dentro) { // em pé: acompanha a pessoa (altura cresce rápido, diminui devagar)
      const a = altura > r.altura ? 0.3 : c.v !== null && c.v < c.volta ? 0.02 : 0;
      r.altura += a * (altura - r.altura); r.ombros += a * (ombros - r.ombros);
    }
    let fundo = 1 - altura / r.altura;
    // andou para trás: o corpo todo encolhe junto, não é agachamento
    if (r.ombros > r.altura * 0.25) { const enc = ombros / r.ombros; if (enc < 0.85 && altura / r.altura > enc * 0.88) fundo = 0; }
    const fez = c.update(fundo, agora);
    if (this.preso(c, agora, 5000)) this.recomecar();
    return fez;
  }

  rosca(lm, prop, agora) {
    const ombros = Math.hypot((lm[P.oE].x - lm[P.oD].x) * prop, lm[P.oE].y - lm[P.oD].y);
    let fez = false;
    for (let b = 0; b < 2; b++) {
      const o = lm[P.oE + b], ct = lm[P.cE + b], pu = lm[P.pE + b], c = this.ciclos[b];
      if ([o, ct, pu].some((p) => (p.visibility ?? 1) < VIS_CONTANDO)) { if (agora - c.pt > 1500) c.zerar(); continue; }
      const braco = Math.hypot((o.x - ct.x) * prop, o.y - ct.y), alvo = Math.max(braco, ombros * 0.8);
      this.escala[b] = this.escala[b] ? this.escala[b] + 0.15 * (alvo - this.escala[b]) : alvo;
      const e = this.escala[b];
      if (ct.y - o.y < e * 0.45) { c.zerar(); continue; } // cotovelo levantado: não é rosca
      // -1 = mão embaixo do cotovelo (braço esticado); +1 = mão no ombro
      const s = Math.max(-1, Math.min(1, (ct.y - pu.y) / e));
      if (c.update((s + 1) / 2, agora) && agora - this.repT > 450) fez = true; // os dois braços juntos valem 1
      if (this.preso(c, agora, 8000)) c.zerar();
    }
    return fez;
  }

  flexao(lm, prop, agora) {
    const c = this.ciclos[0], v = (i) => lm[i].visibility ?? 1;
    const y = (lm[P.oE].y + lm[P.oD].y) / 2, larg = Math.hypot((lm[P.oE].x - lm[P.oD].x) * prop, lm[P.oE].y - lm[P.oD].y);
    const ny = v(P.nariz) > VIS_CONTANDO ? lm[P.nariz].y : null;
    const cot = [P.cE, P.cD].filter((i) => v(i) > 0.5);
    const cotovelo = cot.length ? (cot.reduce((a, i) => a + lm[i].y, 0) / cot.length - y) / larg : null; // ~0,75 com braço esticado, ~0,2 dobrado
    if (!this.ref) this.ref = { y, ny, larg, cotovelo };
    const r = this.ref;
    if (!c.dentro) {
      const a = y < r.y ? 0.4 : c.v !== null && c.v < c.volta ? 0.03 : 0;
      r.y += a * (y - r.y);
      if (ny !== null) r.ny = r.ny === null ? ny : r.ny + a * (ny - r.ny);
      if (c.v === null || c.v < c.volta) {
        r.larg += 0.1 * (larg - r.larg); r.min = null; r.vistos = 0;
        if (cotovelo !== null) r.cotovelo = r.cotovelo === null ? cotovelo : r.cotovelo + 0.1 * (cotovelo - r.cotovelo);
      }
    }
    if (cotovelo !== null) { r.min = r.min == null ? cotovelo : Math.min(r.min, cotovelo); r.vistos = (r.vistos || 0) + 1; }
    const desceuO = (y - r.y) / r.larg, desceuN = ny !== null && r.ny !== null ? (ny - r.ny) / r.larg : desceuO;
    let fez = c.update(0.7 * desceuO + 0.3 * desceuN, agora);
    // ombros desceram mas os cotovelos, bem visíveis, nem dobraram: só balançou o corpo
    if (fez && r.vistos >= 4 && r.cotovelo !== null && r.min > r.cotovelo - 0.15) fez = false;
    // saiu do lugar e ficou parado (ex.: estava ajoelhado e deitou): essa é a nova posição inicial
    if (r.vParado === undefined || Math.abs(c.v - r.vParado) > 0.08) { r.vParado = c.v; r.tParado = agora; }
    if (this.preso(c, agora, 5000) || (c.v > c.volta && agora - r.tParado > 2000)) this.recomecar();
    return fez;
  }
  preso(c, agora, ms) { // saiu da posição inicial e não voltou: a pessoa mudou de lugar
    return c.pronto && c.v > c.volta && agora - c.t0 > ms;
  }
}

// Pulo, agachamento e flexão juntos. Primeiro vê a postura (em pé ou deitado de frente):
// deitado só conta flexão; em pé conta agachamento e pulo, e levantar do agachamento não vale pulo.
const EM_PE = 1.9, DEITADO = 1.5; // altura dos ombros até os tornozelos, em larguras de ombro
export class ContadorMisto {
  constructor(sens, up) {
    this.ex = "misto"; this.count = 0; this.atual = ""; this.pulou = false;
    this.pulo = new JumpCounter({ up });
    this.agacha = new ContadorExercicio("agachamento", sens);
    this.flex = new ContadorExercicio("flexao", sens);
    this.feitos = {}; this.peso = {}; this.postura = "pe"; this.outraT = 0; this.livreT = 0; this.ultT = 0; this.ombros = 0;
  }
  get period() { return this.pulo.period; }
  get saltos() { return this.feitos[""] || 0; }
  get doAtual() { return this.feitos[this.atual] || 0; }
  get fundo() { return (this.postura === "pe" ? this.agacha : this.flex).fundo; }
  get nivel() { return (this.postura === "pe" ? this.agacha : this.flex).nivel; }
  posicao(lm, vw, vh, contando) {
    if (!contando || !lm) return this.agacha.posicao(lm, vw, vh, false);
    const ve = (i) => (lm[i].visibility ?? 1) > VIS_CONTANDO && lm[i].x > -0.02 && lm[i].x < 1.02;
    return { ok: ve(P.oE) && ve(P.oD) && Math.abs(lm[P.oE].x - lm[P.oD].x) * vw / vh > 0.05, msg: "" };
  }
  sumiu(agora) { if (this.postura === "chao") this.flex.sumiu(agora); }
  update(lm, vw, vh, agora) {
    if (!this.ultT) this.ultT = agora;
    const prop = vw / vh, larg = Math.hypot((lm[P.oE].x - lm[P.oD].x) * prop, lm[P.oE].y - lm[P.oD].y);
    this.ombros = this.ombros ? this.ombros + 0.3 * (larg - this.ombros) : larg;
    const oy = (lm[P.oE].y + lm[P.oD].y) / 2, alt = ((lm[P.tE].y + lm[P.tD].y) / 2 - oy) / this.ombros;
    const parece = alt > EM_PE ? "pe" : alt < DEITADO ? "chao" : this.postura;
    if (parece === this.postura) this.outraT = 0;
    else if (!this.outraT) this.outraT = agora;
    else if (agora - this.outraT > 300) {
      this.postura = parece; this.outraT = 0;
      this.agacha.recomecar(); this.flex.recomecar(); this.pulo.rebase();
      this.livreT = agora + 500; // termina de se ajeitar antes de contar
    }
    if (this.outraT || agora < this.livreT) return false;
    if (this.postura === "chao") return this.flex.update(lm, vw, vh, agora) && this.somar("flexao", agora);
    const pe = [P.qE, P.qD, P.tE, P.tD].every((i) => (lm[i].visibility ?? 1) > VIS_CONTANDO);
    if (this.agacha.update(lm, vw, vh, agora)) { this.pulo.rebase(); this.livrePulo = agora + 350; return this.somar("agachamento", agora); }
    const c = this.agacha.ciclos[0];
    if (pe && (c.dentro || c.v > 0.16)) this.livrePulo = agora + 350;
    if (agora < (this.livrePulo || 0)) { this.pulo.rebase(); return false; }
    const qy = (lm[P.qE].y + lm[P.qD].y) / 2, qx = (lm[P.qE].x + lm[P.qD].x) / 2, ox = (lm[P.oE].x + lm[P.oD].x) / 2;
    if ([P.qE, P.qD].some((i) => (lm[i].visibility ?? 1) <= VIS_CONTANDO)) return false;
    return this.pulo.update((oy + qy) / 2, Math.hypot((ox - qx) * prop, oy - qy), agora).jumped && this.somar("", agora);
  }
  somar(ex, agora) {
    this.count++; this.atual = ex; this.pulou = ex === "";
    this.feitos[ex] = (this.feitos[ex] || 0) + 1;
    this.peso[ex] = (this.peso[ex] || 0) + Math.min(5000, Math.max(200, agora - this.ultT));
    this.ultT = agora;
    return true;
  }
  // tempo do treino dividido entre os exercícios: [{ ex: "" (pulo) | "agachamento" | "flexao", n, secs }]
  partes(secs) {
    const tot = Object.values(this.peso).reduce((a, b) => a + b, 0) || 1;
    return ["", "agachamento", "flexao"].filter((ex) => this.feitos[ex]).map((ex) => ({ ex, n: this.feitos[ex], secs: secs * this.peso[ex] / tot }));
  }
}

// Ossos usados na contagem e uma barra que enche até o ponto que vale a repetição.
export function desenharExercicio(ctx, pt, lm, cont, cores, cw, ch, mostrarBarra) {
  const cor = cont.fundo ? "#2fd665" : cores.c1;
  ctx.save();
  ctx.lineCap = "round"; ctx.lineWidth = 6; ctx.strokeStyle = cor; ctx.fillStyle = cor;
  const ve = (i) => lm[i] && (lm[i].visibility ?? 1) > VIS_CONTANDO;
  for (const [a, b] of EXERCICIOS[cont.ex].ossos) {
    if (!ve(a) || !ve(b)) continue;
    const [x1, y1] = pt(a), [x2, y2] = pt(b);
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    for (const [x, y] of [[x1, y1], [x2, y2]]) { ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); ctx.fill(); }
  }
  if (mostrarBarra) { // o desenho é espelhado: x grande = lado esquerdo da tela (a contagem fica no direito)
    const h = ch * 0.34, y0 = ch * 0.42, x = cw - 22;
    ctx.lineWidth = 12; ctx.strokeStyle = "rgba(255,255,255,.22)";
    ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y0 + h); ctx.stroke();
    if (cont.nivel > 0.02) { ctx.strokeStyle = cor; ctx.beginPath(); ctx.moveTo(x, y0 + h); ctx.lineTo(x, y0 + h - h * cont.nivel); ctx.stroke(); }
  }
  ctx.restore();
}
