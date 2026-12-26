// Fundo do treino: troca o que está atrás da pessoa por uma foto (Paris, Londres…).
// O recorte vem do mesmo detector que conta os saltos (outputSegmentationMasks), sem baixar outro modelo.
// Fotos: Unsplash (licença livre, uso comercial permitido): Dwain Norsa (Paris), Anna Hunko (Paris à noite), Yoav Aziz (Londres),
// Gergin Photography (Rio), Josh Miller (Nova York), Marco Grosso (Roma), Pawanpreet Singh (Dubai), Valentin Beauvais (Tóquio),
// Frederick Shaw (academia), Ambitious Studio (crossfit), Temple Noble Art (boxe), Mattia Graziani (quadra).
// Para incluir outro lugar: foto 720x1280 com chão livre embaixo e o monumento ao lado do centro (a pessoa fica no meio),
// mais uma miniatura 210x280 (fundo-<id>.jpg e fundo-<id>-mini.jpg), uma linha aqui e os nomes em montar-app-mobile.mjs.
// "luz" multiplica o vermelho, verde e azul da pessoa para combinar com a cena.
const lugar = (id, grupo, nome, luz) => [id, { nome, grupo, luz, foto: `/fundo-${id}.jpg`, mini: `/fundo-${id}-mini.jpg` }];
export const FUNDOS = Object.fromEntries([
  lugar("paris", "cidades", "Paris", [1.03, 1.01, 0.98]),
  lugar("paris-noite", "cidades", "Paris à noite", [0.88, 0.84, 0.86]),
  lugar("londres", "cidades", "Londres", [0.98, 1, 1.03]),
  lugar("rio", "cidades", "Rio de Janeiro", [1.05, 0.99, 0.9]),
  lugar("nova-york", "cidades", "Nova York", [0.98, 0.94, 0.92]),
  lugar("roma", "cidades", "Roma", [1.03, 0.98, 0.93]),
  lugar("dubai", "cidades", "Dubai", [1.01, 1, 1]),
  lugar("toquio", "cidades", "Tóquio", [0.84, 0.82, 0.97]),
  lugar("academia", "academias", "Musculação", [0.89, 0.92, 0.98]),
  lugar("crossfit", "academias", "Crossfit", [0.91, 0.93, 0.96]),
  lugar("boxe", "academias", "Boxe", [0.97, 0.92, 0.87]),
  lugar("quadra", "academias", "Quadra", [0.99, 0.95, 0.9]),
]);
export const fundoValido = (id) => Object.prototype.hasOwnProperty.call(FUNDOS, id);

const fotos = {};
export function carregarFundo(id) {
  if (!fundoValido(id)) return null;
  const f = fotos[id];
  // se falhou (sem internet), tenta de novo na próxima vez
  if (f && !(f.complete && !f.naturalWidth)) return f;
  const i = new Image();
  i.src = FUNDOS[id].foto;
  return (fotos[id] = i);
}

const LENTO_MS = 110; // detector mais lento que isso, de forma seguida, atrapalha a contagem
const LENTO_VEZES = 20;
const LEVE_MS = 75; // antes de desistir do fundo, troca o recorte fino pelo simples
const LEVE_VEZES = 8;

const novaTela = (op) => { const c = document.createElement("canvas"); return { c, x: c.getContext("2d", op) }; };
const PES = [27, 28, 29, 30, 31, 32];

// média numa janela (2r+1)², com a borda repetida; tmp é só rascunho
function media(src, dst, tmp, w, h, r) {
  const k = 1 / (2 * r + 1);
  for (let y = 0; y < h; y++) {
    const i = y * w, f = i + w - 1;
    let s = src[i] * (r + 1);
    for (let j = 1; j <= r; j++) s += src[Math.min(i + j, f)];
    for (let x = 0; x < w; x++) {
      tmp[i + x] = s * k;
      s += src[Math.min(i + x + r + 1, f)] - src[Math.max(i + x - r, i)];
    }
  }
  const soma = new Float32Array(w), fim = (h - 1) * w;
  for (let x = 0; x < w; x++) soma[x] = tmp[x] * (r + 1);
  for (let j = 1; j <= r; j++) for (let x = 0, i = Math.min(j * w, fim); x < w; x++) soma[x] += tmp[i + x];
  for (let y = 0; y < h; y++) {
    const i = y * w, e = Math.min(i + (r + 1) * w, fim), v = Math.max(i - r * w, 0);
    for (let x = 0; x < w; x++) {
      dst[i + x] = soma[x] * k;
      soma[x] += tmp[e + x] - tmp[v + x];
    }
  }
}

// Recorte fino. A máscara do detector é borrada (256x256 esticada); aqui a borda dela é encaixada na borda
// que existe na imagem (filtro guiado pela cor, em meia resolução) e a cor da casa que sobra no contorno é
// trocada pela cor da própria pessoa.
function criarRefino() {
  const RAIO = 2, EPS = 0.001, LONGE = 7;
  let w = 0, h = 0, B = {}, fila = null, dentro = null;
  const nomes = ["r", "g", "b", "p", "t", "u", "mr", "mg", "mb", "mp", "rp", "gp", "bp", "rr", "rg", "rb", "gg", "gb", "bb", "ar", "ag", "ab", "bo", "fr", "fg", "fb", "fw", "cr", "cg", "cb", "cw", "al"];
  function tamanho(nw, nh) {
    w = nw;
    h = nh;
    if (fila && fila.length >= w * h) return;
    B = {};
    for (const n of nomes) B[n] = new Float32Array(w * h);
    fila = new Int32Array(w * h);
    dentro = new Uint8Array(w * h);
  }
  // só fica o que está ligado ao corpo: almofada ou cortina confundida com gente some
  function soCorpo(marcos, X0, Y0, VW, VH) {
    const { p } = B, total = w * h;
    let n = 0;
    dentro.fill(0);
    const semente = (x, y) => {
      const c = (x * VW - X0) >> 1, l = (y * VH - Y0) >> 1, i = l * w + c;
      if (c >= 0 && c < w && l >= 0 && l < h && p[i] > 0.5 && !dentro[i]) {
        dentro[i] = 1;
        fila[n++] = i;
      }
    };
    for (const m of marcos) semente(m.x, m.y);
    const o = marcos[11], q = marcos[24];
    if (o && q) semente((o.x + q.x) / 2, (o.y + q.y) / 2);
    if (!n) return;
    for (let k = 0; k < n; k++) {
      const i = fila[k], x = i % w;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w])
        if (j >= 0 && j < total && !dentro[j] && p[j] > 0.08) {
          dentro[j] = 1;
          fila[n++] = j;
        }
    }
    for (let i = 0; i < total; i++) if (!dentro[i]) p[i] = 0;
  }
  // px: pixels do pedaço da câmera onde está a pessoa (W x H a partir de X0, Y0, na câmera de VW x VH);
  // mask: 0..1 da câmera inteira; ganho: luz da cena. Escreve em saida (RGBA), do tamanho do pedaço.
  return function refinar(px, X0, Y0, W, H, VW, VH, mask, mw, mh, marcos, ganho, saida) {
    tamanho(W >> 1, H >> 1);
    const { r, g, b, p, t, u, mr, mg, mb, mp, rp, gp, bp, rr, rg, rb, gg, gb, bb, ar, ag, ab, bo, fr, fg, fb, fw, cr, cg, cb, cw, al: alfa } = B, n = w * h;
    for (let y = 0, i = 0; y < h; y++) {
      const l = y * 2 * W, my = Math.min(mh - 1, Math.floor((Y0 + y * 2 + 1) * mh / VH)) * mw;
      for (let x = 0; x < w; x++, i++) {
        const a = (l + x * 2) * 4, c = a + W * 4;
        r[i] = (px[a] + px[a + 4] + px[c] + px[c + 4]) / 1020;
        g[i] = (px[a + 1] + px[a + 5] + px[c + 1] + px[c + 5]) / 1020;
        b[i] = (px[a + 2] + px[a + 6] + px[c + 2] + px[c + 6]) / 1020;
        p[i] = mask[my + Math.min(mw - 1, Math.floor((X0 + x * 2 + 1) * mw / VW))];
      }
    }
    soCorpo(marcos, X0, Y0, VW, VH);
    for (let i = 0; i < n; i++) {
      const R = r[i], G = g[i], A = b[i], P = p[i];
      rp[i] = R * P; gp[i] = G * P; bp[i] = A * P;
      rr[i] = R * R; rg[i] = R * G; rb[i] = R * A; gg[i] = G * G; gb[i] = G * A; bb[i] = A * A;
      const k = P > 0.93 ? 1 : 0;
      fr[i] = R * k; fg[i] = G * k; fb[i] = A * k; fw[i] = k;
      const f = P < 0.05 ? 1 : 0;
      cr[i] = R * f; cg[i] = G * f; cb[i] = A * f; cw[i] = f;
    }
    media(r, mr, t, w, h, RAIO); media(g, mg, t, w, h, RAIO); media(b, mb, t, w, h, RAIO); media(p, mp, t, w, h, RAIO);
    for (const m of [rp, gp, bp, rr, rg, rb, gg, gb, bb]) media(m, m, t, w, h, RAIO);
    for (const m of [fr, fg, fb, fw, cr, cg, cb, cw]) media(m, m, t, w, h, LONGE);
    for (let i = 0; i < n; i++) {
      const R = mr[i], G = mg[i], A = mb[i], P = mp[i];
      if (P < 0.002 || P > 0.998) {
        ar[i] = ag[i] = ab[i] = 0;
        bo[i] = P;
        continue;
      }
      const c0 = rp[i] - R * P, c1 = gp[i] - G * P, c2 = bp[i] - A * P;
      const s00 = rr[i] - R * R + EPS, s01 = rg[i] - R * G, s02 = rb[i] - R * A, s11 = gg[i] - G * G + EPS, s12 = gb[i] - G * A, s22 = bb[i] - A * A + EPS;
      const i00 = s11 * s22 - s12 * s12, i01 = s02 * s12 - s01 * s22, i02 = s01 * s12 - s02 * s11, i11 = s00 * s22 - s02 * s02, i12 = s01 * s02 - s00 * s12, i22 = s00 * s11 - s01 * s01;
      const d = 1 / (s00 * i00 + s01 * i01 + s02 * i02);
      const x = (i00 * c0 + i01 * c1 + i02 * c2) * d, y = (i01 * c0 + i11 * c1 + i12 * c2) * d, z = (i02 * c0 + i12 * c1 + i22 * c2) * d;
      ar[i] = x; ag[i] = y; ab[i] = z;
      bo[i] = P - x * R - y * G - z * A;
    }
    for (const m of [ar, ag, ab, bo]) media(m, m, t, w, h, RAIO);
    media(p, u, t, w, h, 1);
    for (let i = 0; i < n; i++) {
      const viz = u[i];
      if (viz < 0.02 || viz > 0.985) {
        alfa[i] = viz < 0.02 ? 0 : 1;
        continue;
      }
      const R = r[i], G = g[i], A = b[i];
      let v = (ar[i] * R + ag[i] * G + ab[i] * A + bo[i] - 0.35) / 0.3;
      if (fw[i] > 0.01 && cw[i] > 0.01) {
        // a cor do ponto parece mais com o corpo ou com o que está atrás dele?
        const kf = 1 / fw[i], kc = 1 / cw[i], c0 = cr[i] * kc, c1 = cg[i] * kc, c2 = cb[i] * kc;
        const d0 = fr[i] * kf - c0, d1 = fg[i] * kf - c1, d2 = fb[i] * kf - c2, dd = d0 * d0 + d1 * d1 + d2 * d2;
        const cor = (((R - c0) * d0 + (G - c1) * d1 + (A - c2) * d2) / (dd + 1e-6) - 0.3) / 0.4;
        const conf = 0.75 * dd / (dd + 0.03);
        v += ((cor < 0 ? 0 : cor > 1 ? 1 : cor) - (v < 0 ? 0 : v > 1 ? 1 : v)) * conf;
      }
      // a máscara do detector limita os dois, para nenhum puxar um objeto da mesma cor da roupa
      const teto = viz * 4 - 0.6, piso = viz * 4 - 3;
      v = v > teto ? teto : v < piso ? piso : v;
      alfa[i] = v < 0 ? 0 : v > 1 ? 1 : v;
    }
    const [g0, g1, g2] = ganho;
    for (let Y = 0, o = 0; Y < H; Y++) {
      // interpola entre os pontos da meia resolução, senão a borda sai em degraus
      const fy = Math.max(0, Math.min(h - 1, Y / 2 - 0.25)), y0 = fy | 0, y1 = Math.min(h - 1, y0 + 1) * w, ky = fy - y0, l0 = y0 * w;
      for (let X = 0; X < W; X++, o += 4) {
        const fx = X < 1 ? 0 : X / 2 - 0.25, x0 = fx < w - 1 ? fx | 0 : w - 1, x1 = x0 < w - 1 ? x0 + 1 : x0, kx = fx - x0;
        const a0 = alfa[l0 + x0], a1 = alfa[l0 + x1], a2 = alfa[y1 + x0], a3 = alfa[y1 + x1];
        let v = a0 + (a1 - a0) * kx;
        v += (a2 + (a3 - a2) * kx - v) * ky;
        if (v < 0.01) {
          saida[o + 3] = 0;
          continue;
        }
        let R = px[o], G = px[o + 1], A = px[o + 2];
        const i = l0 + x0;
        if (v < 0.99 && fw[i] > 0.01) {
          // perto da borda a cor vem de dentro do corpo, não da parede de trás
          const q = 255 / fw[i], e = 1 - v;
          R += (fr[i] * q - R) * e;
          G += (fg[i] * q - G) * e;
          A += (fb[i] * q - A) * e;
        }
        saida[o] = R * g0;
        saida[o + 1] = G * g1;
        saida[o + 2] = A * g2;
        saida[o + 3] = v * v * (3 - 2 * v) * 255;
      }
    }
  };
}

export function criarFundo(id) {
  const foto = carregarFundo(id), luz = FUNDOS[id].luz || [1, 1, 1];
  const quadro = novaTela({ willReadFrequently: true }), masc = novaTela(), cena = novaTela(), sombra = novaTela(), amostra = novaTela({ willReadFrequently: true });
  const refinar = criarRefino();
  let pessoa = novaTela(), rascunho = novaTela(), dados = null, visto = -1e9, detectadas = 0, lentas = 0, pesadas = 0, vazias = 0, leve = false;
  let ganho = null, saida = null, chao = 0, pes = null, luzVez = 0;

  // uma detecção perdida no meio do salto não faz a pessoa piscar
  const temPessoa = () => performance.now() - visto < 400;

  // puxa de leve a luz da sala (amarelada, escura) para a luz da cena
  function medirLuz() {
    if (ganho && ++luzVez % 10) return;
    amostra.c.width = amostra.c.height = 16;
    amostra.x.drawImage(quadro.c, 0, 0, 16, 16);
    const px = amostra.x.getImageData(0, 0, 16, 16).data, soma = [0, 0, 0];
    for (let i = 0; i < px.length; i++) if (i % 4 < 3) soma[i % 4] += px[i] / 256;
    const alvo = soma.map((v, i) => Math.min(1.18, Math.max(0.88, 1 + (122 / (v + 1) - 1) * 0.3)) * luz[i]);
    ganho = ganho ? ganho.map((v, i) => v + (alvo[i] - v) * 0.4) : alvo;
  }

  // retângulo (em pontos da câmera, par e com folga) onde a máscara tem alguém
  function ondeEsta(a, mw, mh, W, H) {
    let x0 = mw, x1 = -1, y0 = mh, y1 = -1;
    for (let y = 0; y < mh; y += 3)
      for (let x = 0, i = y * mw; x < mw; x += 3)
        if (a[i + x] > 0.1) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          y1 = y;
        }
    const ini = (v, k) => Math.max(0, Math.floor(v * k) - 20 & ~31), fim = (v, k, max) => Math.min(max & ~1, Math.ceil(v * k) + 52 & ~31);
    const X = ini(x0, W / mw), Y = ini(y0, H / mh);
    return [X, Y, fim(x1, W / mw, W) - X, fim(y1, H / mh, H) - Y];
  }

  function acharPes(marcos) {
    const v = PES.map((i) => marcos[i]).filter((m) => m && (m.visibility ?? 1) > 0.4 && m.y < 1);
    if (v.length < 2) {
      pes = null;
      return;
    }
    const y = Math.max(...v.map((m) => m.y)), xs = v.map((m) => m.x), e = Math.min(...xs), d = Math.max(...xs);
    // o chão é o ponto mais baixo dos pés; desce na hora e sobe devagar se a pessoa se afastar
    chao = y > chao ? y : chao + (y - chao) * 0.012;
    pes = { x: (e + d) / 2, larg: d - e, alto: Math.max(0, chao - y) };
  }

  function recortar(mask, marcos) {
    const mw = mask.width, mh = mask.height, a = mask.getAsFloat32Array(), W = quadro.c.width, H = quadro.c.height;
    let soma = 0;
    for (let i = 0; i < a.length; i += 7) if (a[i] > 0.55) soma++;
    if (soma < a.length / 7 * 0.01) return false;
    const { c, x } = rascunho;
    if (c.width !== W || c.height !== H) {
      c.width = W;
      c.height = H;
    }
    if (!leve) {
      medirLuz();
      const [X, Y, w, h] = ondeEsta(a, mw, mh, W, H);
      if (!saida || saida.width !== w || saida.height !== h) saida = x.createImageData(w, h);
      refinar(quadro.x.getImageData(X, Y, w, h).data, X, Y, w, h, W, H, a, mw, mh, marcos, ganho, saida.data);
      x.clearRect(0, 0, W, H);
      x.putImageData(saida, X, Y);
    } else {
      if (masc.c.width !== mw || masc.c.height !== mh || !dados) {
        masc.c.width = mw;
        masc.c.height = mh;
        dados = masc.x.createImageData(mw, mh);
      }
      const p = dados.data;
      for (let i = 0, k = 3; i < a.length; i++, k += 4) {
        const v = (a[i] - 0.35) * 2.5;
        p[k] = v <= 0 ? 0 : v >= 1 ? 255 : v * 255;
      }
      masc.x.putImageData(dados, 0, 0);
      x.globalCompositeOperation = "copy";
      x.drawImage(masc.c, 0, 0, W, H);
      x.globalCompositeOperation = "source-in";
      x.drawImage(quadro.c, 0, 0);
      x.globalCompositeOperation = "source-over";
    }
    [pessoa, rascunho] = [rascunho, pessoa];
    return true;
  }

  return {
    pronto: () => foto.complete && foto.naturalWidth > 0,
    // Detecta num retrato parado do vídeo, para o recorte casar com a imagem exata de onde saiu.
    detectar(lmk, video, agora) {
      const { c, x } = quadro, w = video.videoWidth, h = video.videoHeight;
      if (c.width !== w || c.height !== h) {
        c.width = w;
        c.height = h;
      }
      x.drawImage(video, 0, 0, w, h);
      // usar o retorno, não a forma com callback: com callback, o recorte na GPU volta todo zerado
      const r = lmk.detectForVideo(c, agora), mascaras = r.segmentationMasks || [];
      const marcos = r.landmarks && r.landmarks[0] || null;
      try {
        if (marcos) {
          if (mascaras[0] && recortar(mascaras[0], marcos)) {
            visto = performance.now();
            vazias = 0;
            acharPes(marcos);
          } else vazias++;
        }
      } finally {
        mascaras.forEach((m) => m.close());
      }
      return marcos;
    },
    // true quando o celular não está dando conta (as primeiras detecções são sempre lentas e não contam)
    pesado(ms) {
      if (++detectadas <= 10) return false;
      pesadas = ms > LEVE_MS ? pesadas + 1 : 0;
      if (!leve && pesadas >= LEVE_VEZES) {
        leve = true;
        lentas = 0;
        return false;
      }
      lentas = ms > LENTO_MS ? lentas + 1 : 0;
      return lentas >= LENTO_VEZES;
    },
    // o detector acha a pessoa mas o celular não entrega o recorte dela
    semRecorte: () => vazias >= 12,
    temPessoa,
    desenharFoto(x, cw, ch) {
      // foco na pessoa: a cidade fica um pouco desfocada, como numa foto de retrato (sem ctx.filter, que o Safari não tem)
      const w = foto.naturalWidth, h = foto.naturalHeight, F = 0.5;
      if (!cena.c.width || cena.id !== id) {
        cena.c.width = Math.round(w * F);
        cena.c.height = Math.round(h * F);
        cena.x.imageSmoothingQuality = "high";
        cena.x.drawImage(foto, 0, 0, cena.c.width, cena.c.height);
        cena.id = id;
      }
      const s = Math.max(cw / w, ch / h);
      // ancora embaixo: em tela larga corta o céu, nunca o chão onde a pessoa pisa
      x.drawImage(cena.c, (cw - w * s) / 2, ch - h * s, w * s, h * s);
    },
    // sombra no chão: fica onde a pessoa pisa e enfraquece enquanto ela está no ar
    desenharSombra(x, ox, oy, w, h) {
      if (!pes || !temPessoa()) return;
      if (sombra.c.width !== 128) {
        sombra.c.width = sombra.c.height = 128;
        const g = sombra.x.createRadialGradient(64, 64, 0, 64, 64, 64);
        g.addColorStop(0, "rgba(10,12,18,.62)");
        g.addColorStop(0.45, "rgba(10,12,18,.34)");
        g.addColorStop(1, "rgba(10,12,18,0)");
        sombra.x.fillStyle = g;
        sombra.x.fillRect(0, 0, 128, 128);
      }
      const ar = Math.min(1, pes.alto / 0.12), lw = (pes.larg * w + h * 0.09) * (1 + ar * 0.25), lh = Math.max(h * 0.035, lw * 0.2);
      x.save();
      x.globalAlpha *= 1 - ar * 0.5;
      x.drawImage(sombra.c, ox + pes.x * w - lw / 2, oy + chao * h - lh * 0.6, lw, lh);
      x.restore();
    },
    desenharPessoa(x, ox, oy, w, h) {
      if (temPessoa()) x.drawImage(pessoa.c, ox, oy, w, h);
    },
  };
}
