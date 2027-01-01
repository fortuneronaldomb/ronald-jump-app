// Monta o MP4 do treino quadro a quadro (WebCodecs), com o tempo de cada quadro dado pelo app.
// Existe por causa do iPhone: no iOS 26 e 27 o gravador do Safari (MediaRecorder em mp4) pode parar a imagem no meio
// do vídeo e errar a duração (bugs.webkit.org 315091). Carregado só quando a pessoa grava o treino.
import { Output, Mp4OutputFormat, StreamTarget, CanvasSource, AudioSampleSource, AudioSample, canEncodeVideo, canEncodeAudio } from "mediabunny";

const VIDEO = "avc", AUDIO = "aac", BITS_SOM = 128000;

export async function suporta({ w, h, bits, taxa }) {
  if (typeof VideoEncoder === "undefined" || typeof AudioEncoder === "undefined") return false;
  const r = await Promise.all([canEncodeVideo(VIDEO, { width: w, height: h, bitrate: bits }), canEncodeAudio(AUDIO, { numberOfChannels: 1, sampleRate: taxa, bitrate: BITS_SOM })]);
  return r[0] && r[1];
}

// taxa: amostras por segundo do som (0 = vídeo sem som)
export function criarMp4({ canvas, bits, fps, taxa, aoErro }) {
  // o arquivo vai sendo guardado em pedaços (Blob), sem uma cópia inteira na memória; as correções do fim entram por cima
  const partes = [], remendos = [];
  let tam = 0;
  const alvo = new WritableStream({
    write({ data, position }) {
      if (position === tam) {
        partes.push(new Blob([data]));
        tam += data.byteLength;
      } else if (position + data.byteLength <= tam) remendos.push([position, data.slice()]);
      else throw new Error("vídeo fora de ordem");
    }
  });
  const saida = new Output({ format: new Mp4OutputFormat({ fastStart: false }), target: new StreamTarget(alvo, { chunked: true, chunkSize: 2 ** 20 }) });
  const m = { pacotes: 0, erro: null, tempo: 0 };
  const falha = (e) => {
    if (m.erro) return;
    m.erro = e || new Error("vídeo");
    aoErro(m.erro);
  };
  // "realtime": no modo padrão o Safari pode nunca devolver os quadros
  const video = new CanvasSource(canvas, { codec: VIDEO, bitrate: bits, keyFrameInterval: 2, latencyMode: "realtime", onEncodedPacket: () => { m.pacotes++; } });
  saida.addVideoTrack(video, { frameRate: fps });
  const audio = taxa ? new AudioSampleSource({ codec: AUDIO, bitrate: BITS_SOM }) : null;
  if (audio) saida.addAudioTrack(audio);
  let pronto = false, fila = 0, ultimo = -1, amostras = 0;
  const comecou = saida.start().then(() => { pronto = true; }).catch(falha);

  const som = (dados) => {
    const s = new AudioSample({ data: dados, format: "f32-planar", numberOfChannels: 1, sampleRate: taxa, timestamp: amostras / taxa });
    amostras += dados.length;
    audio.add(s).catch(falha).finally(() => s.close());
  };
  // o som nunca fica para trás da imagem: se ele parar (ligação, Siri, fone trocado), entra silêncio no lugar
  const completarSom = (t) => {
    let falta = Math.round(t * taxa) - amostras;
    while (falta > 0) {
      const n = Math.min(falta, taxa);
      som(new Float32Array(n));
      falta -= n;
    }
  };
  return Object.assign(m, {
    // t: segundos de vídeo, sem contar pausas. Devolve false se o quadro foi pulado (celular ocupado).
    quadro(t) {
      if (!pronto || m.erro || fila > 3 || t <= ultimo) return false;
      if (audio && t * taxa - amostras > taxa) completarSom(t);
      const q = ultimo < 0 ? 0 : t; // o vídeo sempre começa do zero
      ultimo = t;
      m.tempo = t;
      fila++;
      video.add(q, 1 / fps).catch(falha).finally(() => { fila--; });
      return true;
    },
    // pedaço de som gravado até o segundo t
    som(dados, t) {
      if (!pronto || m.erro || !audio || amostras + dados.length > (t + 0.25) * taxa) return;
      som(dados);
    },
    async fechar() {
      await comecou;
      if (audio && !m.erro) completarSom(m.tempo);
      await saida.finalize();
      let b = new Blob(partes, { type: "video/mp4" });
      for (const [p, d] of remendos) b = new Blob([b.slice(0, p), d, b.slice(p + d.byteLength)], { type: "video/mp4" });
      return b;
    },
    cancelar() {
      comecou.then(() => saida.cancel()).catch(() => {});
    }
  });
}
