// Servidor do Ronald Jump Kids. É separado do servidor do app adulto: só entrega arquivos e não guarda dado nenhum.
// Uso: node kids/servidor.mjs (PORT define a porta)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KIDS = path.dirname(fileURLToPath(import.meta.url)), RAIZ = path.dirname(KIDS);
const MODELO = process.env.KIDS_MODELO || path.join(KIDS, 'modelo', 'pose_landmarker_lite.task');
const MODELO_URL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task';
const PORT = process.env.PORT || 3100;

// Lista fechada: só o que está aqui sai do servidor.
const MIDIA = '/vendor/mediapipe/';
const ARQUIVOS = new Map([
  ...['index.html', 'estilo.css', 'app.js', 'manifest.webmanifest', 'lilita-one.woff2', 'nunito.woff2', 'termo.html', 'termo.css'].map((n) => ['/' + n, path.join(KIDS, n)]),
  ...['icon-192.png', 'icon-512.png', 'apple-touch-icon.png'].map((n) => ['/icons/' + n, path.join(RAIZ, n)]),
  [MIDIA + 'vision_bundle.mjs', path.join(RAIZ, 'vision_bundle.mjs')],
  ...['vision_wasm_internal.js', 'vision_wasm_internal.wasm', 'vision_wasm_module_internal.js', 'vision_wasm_module_internal.wasm'].map((n) => [MIDIA + 'wasm/' + n, path.join(RAIZ, n)]),
  ['/modelo/pose_landmarker_lite.task', MODELO],
]);
ARQUIVOS.set('/', ARQUIVOS.get('/index.html'));

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.task': 'application/octet-stream' };
// A página só consegue enviar algo para o endereço do registro sem nome da autorização, escrito no index.html.
const ACEITE = /<meta name="servidor-aceite" content="(https:\/\/[a-z0-9.-]+)">/.exec(fs.readFileSync(path.join(KIDS, 'index.html'), 'utf8'))[1];
const CSP = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; font-src 'self'; connect-src 'self' " + ACEITE + "; worker-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

async function baixarModelo() {
  if (fs.existsSync(MODELO) && fs.statSync(MODELO).size > 1e6) return;
  try {
    const r = await fetch(MODELO_URL);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    fs.mkdirSync(path.dirname(MODELO), { recursive: true });
    fs.writeFileSync(MODELO, Buffer.from(await r.arrayBuffer()));
    console.log('Modelo de pose baixado.');
  } catch (e) { console.error('Não consegui baixar o modelo de pose:', e.message); }
}
await baixarModelo();

http.createServer((req, res) => {
  const p = new URL(req.url, 'http://x').pathname;
  const proto = String(req.headers['x-forwarded-proto'] || '').split(',').pop().trim();
  if (proto === 'http') { res.writeHead(301, { Location: 'https://' + req.headers.host + req.url }); return res.end(); }
  if (proto === 'https') res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  res.setHeader('Content-Security-Policy', CSP);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(), geolocation=(), payment=()');
  const fim = (cod, txt) => { res.writeHead(cod, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end(txt); };
  if (req.method !== 'GET' && req.method !== 'HEAD') return fim(405, 'Método não permitido');
  if (p === '/saude') return fim(200, 'ok');
  const f = ARQUIVOS.get(p);
  if (!f) return fim(404, 'Não encontrado');
  fs.stat(f, (e, st) => {
    if (e || !st.isFile()) return fim(404, 'Não encontrado');
    const pesado = p.startsWith(MIDIA) || p.startsWith('/modelo/') || p.endsWith('.woff2');
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Content-Length': st.size, 'Cache-Control': pesado ? 'public, max-age=604800' : 'no-cache' });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(f).on('error', () => res.destroy()).pipe(res);
  });
}).listen(PORT, () => console.log('Ronald Jump Kids na porta ' + PORT));
