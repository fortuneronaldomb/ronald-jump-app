// Monta a pasta app-lojas/www com o app pronto para o Capacitor (Android e iPhone).
// Pega os arquivos soltos da raiz do repositório (os mesmos que o Railway serve) e faz
// os ajustes que só o app das lojas precisa. NÃO altera nada da versão do site.
//
// Uso:  npm run montar                      (servidor padrão: https://app.ronaldjump.com.br)
//       npm run montar -- https://outro.endereco
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const API = (process.argv[2] || process.env.RJ_API_BASE || 'https://app.ronaldjump.com.br').replace(/\/+$/, '');
if (!/^https:\/\/[^/\s]+$/.test(API)) { console.error('Endereço inválido: ' + API + '\nUse algo como https://app.ronaldjump.com.br'); process.exit(1); }

const aqui = path.dirname(fileURLToPath(import.meta.url));
const raiz = path.resolve(aqui, '..');
const www = path.join(aqui, 'www');

// destino dentro de www  ->  arquivo solto na raiz do repositório (mesmo nome)
const arquivos = [
  'index.html', 'entrar.html', 'entrar.js', 'boot.js', 'style.css', 'app.js', 'privacidade.html', 'excluir-conta.html', 'manifest.webmanifest',
  'tema.js', 'splash.js', 'site.css',
  'fundo-paris.jpg', 'fundo-paris-mini.jpg', 'fundo-paris-noite.jpg', 'fundo-paris-noite-mini.jpg', 'fundo-londres.jpg', 'fundo-londres-mini.jpg',
  'vendor/fonts/barlow-condensed-latin-700-normal.woff2', 'vendor/fonts/space-grotesk-latin-700-normal.woff2',
  'icons/logo.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png',
  'vendor/fonts/big-shoulders-display-latin-700-normal.woff2', 'vendor/fonts/big-shoulders-display-latin-900-normal.woff2',
  'vendor/fonts/dm-sans-latin-400-normal.woff2', 'vendor/fonts/dm-sans-latin-700-normal.woff2',
  'vendor/mediapipe/vision_bundle.mjs',
  'vendor/mediapipe/wasm/vision_wasm_internal.js', 'vendor/mediapipe/wasm/vision_wasm_internal.wasm',
  'vendor/mediapipe/wasm/vision_wasm_module_internal.js', 'vendor/mediapipe/wasm/vision_wasm_module_internal.wasm'
];
const opcionais = ['jump-counter.js', 'celebration.js'];

fs.rmSync(www, { recursive: true, force: true });
const faltam = [];
const achar = dest => [path.join(raiz, 'public', dest), path.join(raiz, path.basename(dest))].find(f => fs.existsSync(f));
for (const dest of arquivos) {
  const src = achar(dest);
  if (!src) { faltam.push(dest); continue; }
  fs.mkdirSync(path.dirname(path.join(www, dest)), { recursive: true });
  fs.copyFileSync(src, path.join(www, dest));
}
for (const dest of opcionais) { const src = achar(dest); if (src) fs.copyFileSync(src, path.join(www, dest)); }
if (faltam.length) { console.error('Arquivos que não encontrei na raiz do repositório:\n - ' + faltam.join('\n - ')); process.exit(1); }

// ---- ajustes de texto: se algum trecho mudar no app, o script avisa em vez de gerar um app quebrado ----
const avisos = [];
function trocar(arquivo, de, para, { todos = false, obrigatorio = true } = {}) {
  const f = path.join(www, arquivo);
  let t = fs.readFileSync(f, 'utf8');
  const achou = typeof de === 'string' ? t.includes(de) : de.test(t);
  if (!achou) { (obrigatorio ? faltam : avisos).push(`${arquivo}: não achei "${de}"`); return; }
  t = typeof de === 'string' ? (todos ? t.split(de).join(para) : t.replace(de, para)) : t.replace(de, para);
  fs.writeFileSync(f, t);
}

// 1) endereço do servidor (login, treinos e ranking) + marca de "app das lojas"
fs.writeFileSync(path.join(www, 'config.js'),
  `window.RJ_API_BASE=${JSON.stringify(API)};\nwindow.RJ_SITE=${JSON.stringify(API)};\nwindow.RJ_NATIVO=true;\n` +
  `document.documentElement.classList.add('rj-nativo');\n`);

// 2) páginas: sem o "?v=__V__" (quem troca isso é o servidor) e com trava de conexões (CSP)
const csp = `default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: ${API}; media-src 'self' blob:; font-src 'self'; connect-src 'self' ${API} https://storage.googleapis.com; worker-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'self'`;
const cssNativo = `<style id="rj-nativo">
/* App das lojas: nada de "adicionar/instalar na tela inicial" (o app já vem da loja), sem aviso de
   nova versão do site, sem "Verificar atualização" (atualiza pela loja) e sem link para a versão do site */
#ctaApp, #cta, #guia, #guiaNota, #install, #iosHint, #instCard, #instSheet, #avisoApp,
#avisoAtu, #btnAtualizar, #atuNovidades, a[href="/estavel/"] { display: none !important; }
/* Lojas: a compra pela Hotmart não pode aparecer no app (regras da Apple e do Google). Ver CHECKLIST, item 1. */
#paywall p.muted, #pwComprar { display: none !important; }
</style>`;
for (const pagina of ['index.html', 'entrar.html', 'privacidade.html']) {
  trocar(pagina, '<meta charset="utf-8">', `<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="${csp}">\n${cssNativo}`);
  if (pagina === 'privacidade.html') continue;
  trocar(pagina, '?v=__V__', '', { todos: true });
  // links para a política abrem dentro do app (no iPhone, "nova aba" não abre nada)
  trocar(pagina, / target="_blank" rel="noopener"/g, '');
  // o manifesto é coisa do site instalável; no app nativo não serve
  trocar(pagina, /<link rel="manifest"[^>]*>\n?/, '');
}
// privacidade.html: botão de voltar (no iPhone não existe botão "voltar" do sistema)
trocar('excluir-conta.html', '<meta charset="utf-8">', `<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="${csp}">\n${cssNativo}`, { obrigatorio: false });
trocar('excluir-conta.html', /<body([^>]*)>/, '<body$1>\n<p style="margin:16px"><a href="/" style="color:inherit">← Voltar ao app</a></p>');
trocar('privacidade.html', /<body([^>]*)>/, '<body$1>\n<p style="margin:16px"><a href="/" style="color:inherit">← Voltar ao app</a></p>');

// 3) arquivos de script: sem service worker (o app já vem com tudo dentro) e chamadas que usavam o endereço do site
trocar('app.js', 'navigator.serviceWorker.register("/sw.js")', 'Promise.resolve()');
trocar('entrar.js', 'navigator.serviceWorker.register("/sw.js")', 'Promise.resolve()');
trocar('entrar.js', 'fetch("/api/health"', 'fetch((window.RJ_API_BASE || "") + "/api/health"');
trocar('app.js', 'url: location.origin', 'url: window.RJ_SITE || location.origin', { obrigatorio: false });
trocar('entrar.js', 'var link = location.origin + "/entrar.html"', 'var link = (window.RJ_SITE || location.origin) + "/entrar.html"', { obrigatorio: false });

// 4) Apple Saúde / Health Connect e relógio (só no app das lojas): ponte + opção no Perfil + avisos do treino
fs.copyFileSync(path.join(aqui, 'nativo', 'saude-relogio.js'), path.join(www, 'saude-relogio.js'));
trocar('index.html', '<script src="/config.js"></script>', '<script src="/config.js"></script>\n<script src="/saude-relogio.js" defer></script>');
trocar('index.html', '<label class="switch so-conta"><input type="checkbox" id="pRank"><span>Aparecer no ranking mundial</span></label>',
  '<label class="switch so-conta"><input type="checkbox" id="pRank"><span>Aparecer no ranking mundial</span></label>\n' +
  '    <label class="switch" id="pSaudeLbl" hidden><input type="checkbox" id="pSaude"><span id="pSaudeTxt">Salvar meus treinos no app de saúde</span></label>\n' +
  '    <p class="muted" id="pSaudeMsg" role="status" hidden></p>\n' +
  '    <p class="muted" id="pRelogio" hidden></p>');
const RJ = 'window.RJSaude && window.RJSaude.';
trocar('app.js', '  $("workout").hidden = false;\n  $("stop").hidden = true;', '  $("workout").hidden = false;\n  ' + RJ + 'inicio();\n  $("stop").hidden = true;');
trocar('app.js', '      const k = kcalAgora();\n', '      const k = kcalAgora();\n      ' + RJ + 'aoVivo(counter.count, active, k);\n');
trocar('app.js', '  W.running = false;\n  cancelAnimationFrame(W.raf);', '  W.running = false;\n  ' + RJ + 'fim();\n  cancelAnimationFrame(W.raf);');
// grava no app de saúde só a parte de pular corda (agachamento, rosca e flexão não são "pular corda")
trocar('app.js', 'history.unshift(...itens);', 'history.unshift(...itens);\n  ' + RJ + 'treinoFeito(itens);');

if (faltam.length) { console.error('Não consegui montar o app. Ajustes que não encaixaram (o código do app mudou):\n - ' + faltam.join('\n - ')); process.exit(1); }
for (const a of avisos) console.warn('Aviso (sem problema): ' + a);

// 5) modelo de detecção do corpo dentro do app (funciona sem internet e abre mais rápido)
const modeloDest = path.join(www, 'model', 'pose_landmarker_lite.task');
const modeloCache = path.join(aqui, 'cache', 'pose_landmarker_lite.task');
const MODELO = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task';
fs.mkdirSync(path.dirname(modeloDest), { recursive: true });
if (!fs.existsSync(modeloCache)) {
  try {
    const r = await fetch(MODELO); if (!r.ok) throw new Error('HTTP ' + r.status);
    fs.mkdirSync(path.dirname(modeloCache), { recursive: true });
    fs.writeFileSync(modeloCache, Buffer.from(await r.arrayBuffer()));
  } catch (e) {
    console.warn('ATENÇÃO: não consegui baixar o modelo de detecção (' + e.message + '). O app vai baixá-lo da internet na primeira vez.\nPara incluir, baixe e salve em app-lojas/cache/pose_landmarker_lite.task:\n' + MODELO);
  }
}
if (fs.existsSync(modeloCache)) fs.copyFileSync(modeloCache, modeloDest);

const versao = /<meta name="rj-versao" content="(\d+)"/.exec(fs.readFileSync(path.join(www, 'index.html'), 'utf8'));
console.log(`Pronto: app-lojas/www montada (versão do app ${versao ? versao[1] : '?'}; servidor ${API}).`);
