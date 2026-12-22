// Fundo do treino: troca o que está atrás da pessoa por uma foto (Paris, Londres…).
// O recorte vem do mesmo detector que conta os saltos (outputSegmentationMasks), sem baixar outro modelo.
// Fotos: Unsplash (licença livre, uso comercial permitido): Dwain Norsa (Paris), Anna Hunko (Paris à noite), Yoav Aziz (Londres).
// Para incluir outra cidade: foto 720x1280 com chão livre embaixo e o monumento ao lado do centro (a pessoa fica no meio),
// mais uma miniatura 210x280, e uma linha aqui.
export const FUNDOS = {
  paris: { nome: "Paris", foto: "/fundo-paris.jpg", mini: "/fundo-paris-mini.jpg" },
  "paris-noite": { nome: "Paris à noite", foto: "/fundo-paris-noite.jpg", mini: "/fundo-paris-noite-mini.jpg", tom: "rgba(8,12,34,.14)" },
  londres: { nome: "Londres", foto: "/fundo-londres.jpg", mini: "/fundo-londres-mini.jpg" },
};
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

export function criarFundo(id) {
  const foto = carregarFundo(id), tom = FUNDOS[id].tom;
  const nova = () => { const c = document.createElement("canvas"); return { c, x: c.getContext("2d") }; };
  const quadro = nova(), masc = nova();
  let pessoa = nova(), rascunho = nova(), dados = null, visto = -1e9, detectadas = 0, lentas = 0, vazias = 0;

  // uma detecção perdida no meio do salto não faz a pessoa piscar
  const temPessoa = () => performance.now() - visto < 400;

  function recortar(mask) {
    const w = mask.width, h = mask.height, a = mask.getAsFloat32Array();
    if (masc.c.width !== w || masc.c.height !== h || !dados) {
      masc.c.width = w;
      masc.c.height = h;
      dados = masc.x.createImageData(w, h);
    }
    const p = dados.data;
    let soma = 0;
    for (let i = 0, k = 3; i < a.length; i++, k += 4) {
      const v = (a[i] - 0.35) * 2.5;
      p[k] = v <= 0 ? 0 : v >= 1 ? 255 : v * 255;
      if (v > 0.5) soma++;
    }
    if (soma < a.length * 0.01) return false;
    masc.x.putImageData(dados, 0, 0);
    const { c, x } = rascunho;
    if (c.width !== quadro.c.width || c.height !== quadro.c.height) {
      c.width = quadro.c.width;
      c.height = quadro.c.height;
    }
    x.globalCompositeOperation = "copy";
    x.drawImage(masc.c, 0, 0, c.width, c.height);
    x.globalCompositeOperation = "source-in";
    x.drawImage(quadro.c, 0, 0);
    if (tom) {
      x.globalCompositeOperation = "source-atop";
      x.fillStyle = tom;
      x.fillRect(0, 0, c.width, c.height);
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
          if (mascaras[0] && recortar(mascaras[0])) {
            visto = performance.now();
            vazias = 0;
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
      lentas = ms > LENTO_MS ? lentas + 1 : 0;
      return lentas >= LENTO_VEZES;
    },
    // o detector acha a pessoa mas o celular não entrega o recorte dela
    semRecorte: () => vazias >= 12,
    temPessoa,
    desenharFoto(x, cw, ch) {
      const w = foto.naturalWidth, h = foto.naturalHeight, s = Math.max(cw / w, ch / h);
      // ancora embaixo: em tela larga corta o céu, nunca o chão onde a pessoa pisa
      x.drawImage(foto, (cw - w * s) / 2, ch - h * s, w * s, h * s);
    },
    desenharPessoa(x, ox, oy, w, h) {
      if (temPessoa()) x.drawImage(pessoa.c, ox, oy, w, h);
    },
  };
}
