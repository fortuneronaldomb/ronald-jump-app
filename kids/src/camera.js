// Câmera e detecção do corpo. A imagem é lida quadro a quadro no próprio celular e descartada.
let detector = null, carregando = null, aparelho = 'GPU', stream = null, erros = 0;
export const video = document.createElement('video');
video.playsInline = true;
video.muted = true;

async function criar(delegate) {
  const { FilesetResolver, PoseLandmarker } = await import('/vendor/mediapipe/vision_bundle.mjs');
  const arquivos = await FilesetResolver.forVisionTasks('/vendor/mediapipe/wasm');
  const d = await PoseLandmarker.createFromOptions(arquivos, {
    baseOptions: { modelAssetPath: '/modelo/pose_landmarker_lite.task', delegate }, runningMode: 'VIDEO', numPoses: 1,
    minPoseDetectionConfidence: 0.4, minPosePresenceConfidence: 0.4, minTrackingConfidence: 0.5,
  });
  aparelho = delegate;
  return d;
}
export async function carregar() {
  if (detector) return;
  carregando = carregando || criar(aparelho).catch(() => criar('CPU'));
  try { detector = await carregando; } finally { carregando = null; }
}
export async function ligar() {
  desligar();
  stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
  video.srcObject = stream;
  await video.play();
}
export function desligar() {
  if (stream) for (const t of stream.getTracks()) t.stop();
  stream = null;
  video.srcObject = null;
}
export const viva = () => !!stream && stream.getVideoTracks().some((t) => t.readyState === 'live');

function trocarParaCPU() {
  aparelho = 'CPU'; erros = 0;
  try { detector.close(); } catch {}
  detector = null;
  carregar().catch(() => {});
}
// Pontos do corpo no quadro atual, ou null. Se a GPU falhar, ou for lenta demais para acompanhar um pulo, troca para a CPU.
let medidas = [];
export function detectar(agora) {
  if (!detector) return null;
  try {
    const t = performance.now(), r = detector.detectForVideo(video, agora);
    erros = 0;
    if (aparelho === 'GPU' && medidas.length < 14) {
      medidas.push(performance.now() - t);
      if (medidas.length === 14 && medidas.slice(6).sort((x, y) => x - y)[4] > 120) trocarParaCPU(); // as 6 primeiras são de aquecimento
    }
    return (r.landmarks && r.landmarks[0]) || null;
  } catch {
    if (++erros >= 15 && aparelho === 'GPU') trocarParaCPU();
    return null;
  }
}
