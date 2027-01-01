// Prende as pontas da corda nas mãos. O detector lê a mão algumas vezes por segundo e a câmera mostra
// imagens mais novas que a última leitura: por isso a posição é adiantada pela velocidade da mão.
// Pontos do corpo: MediaPipe Pose.
const LADOS = { l: { ombro: 11, cotovelo: 13, pulso: 15, mindinho: 17, indicador: 19 }, r: { ombro: 12, cotovelo: 14, pulso: 16, mindinho: 18, indicador: 20 } };
const VISTA = 0.25, ADIANTA_MS = 130, SEGURA_MS = 900;
const mistura = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

// centro da mão fechada: entre o pulso e os nós dos dedos
function lerMao(P, lm, L) {
  const ve = (i) => lm[i] && (lm[i].visibility ?? 1) > VISTA;
  if (!ve(L.pulso)) return null;
  const pulso = P(L.pulso);
  if (ve(L.indicador) && ve(L.mindinho)) return mistura(pulso, mistura(P(L.indicador), P(L.mindinho), 0.5), 0.7);
  return ve(L.cotovelo) ? mistura(P(L.cotovelo), pulso, 1.2) : pulso;
}

export function seguirMaos() {
  const maos = {};
  // tQuadro: hora da imagem que está na tela; novo: esta é uma leitura nova do detector
  return (P, lm, largura, tQuadro, novo) => {
    const oL = P(11), oR = P(12), meio = mistura(oL, oR, 0.5), saida = {};
    for (const k of ["l", "r"]) {
      const L = LADOS[k], fora = Math.sign((k === "l" ? oL : oR)[0] - meio[0]) || 1;
      const solta = [(k === "l" ? oL : oR)[0] + fora * largura * 0.35, meio[1] + largura * 1.5]; // braço ao lado do corpo
      const lida = lerMao(P, lm, L);
      let m = maos[k];
      if (!m) m = maos[k] = { p: lida || solta, lida: null, v: [0, 0], t: tQuadro, dir: [fora, 0], rel: null };
      if (novo) {
        if (lida) {
          const dt = tQuadro - m.t;
          if (m.lida && dt > 0 && dt < 300) m.v = mistura(m.v, [(lida[0] - m.lida[0]) / dt, (lida[1] - m.lida[1]) / dt], 0.7);
          else if (dt >= 300) m.v = [0, 0];
          // parada: suaviza o tremor; em movimento: vai direto para a mão
          const longe = Math.hypot(lida[0] - m.p[0], lida[1] - m.p[1]) / largura;
          m.p = mistura(m.p, lida, Math.min(1, 0.35 + longe * 8));
          m.lida = lida;
          m.t = tQuadro;
          const c = P(L.cotovelo), d = [(lida[0] - c[0]) / largura + fora * 0.3, (lida[1] - c[1]) / largura], n = Math.hypot(d[0], d[1]) || 1;
          m.dir = mistura(m.dir, [d[0] / n, d[1] / n], 0.4);
        } else {
          // a câmera perdeu a mão: ela continua no mesmo lugar em relação aos ombros e, se demorar, desce para o lado do corpo
          const guardada = m.rel ? [meio[0] + m.rel[0] * largura, meio[1] + m.rel[1] * largura] : solta;
          m.p = tQuadro - m.t < SEGURA_MS ? guardada : mistura(m.p, solta, 0.15);
          m.v = [0, 0];
          m.lida = null;
        }
        m.rel = [(m.p[0] - meio[0]) / largura, (m.p[1] - meio[1]) / largura];
      }
      const dt = Math.min(ADIANTA_MS, Math.max(0, tQuadro - m.t)), passo = Math.hypot(m.v[0], m.v[1]) * dt, f = passo > largura * 0.5 ? largura * 0.5 / passo : 1;
      const x = m.p[0] + m.v[0] * dt * f, y = m.p[1] + m.v[1] * dt * f;
      saida[k] = { x, y, dir: m.dir };
    }
    return saida;
  };
}
