// Ronald Jump Kids: telas e o jogo. A contagem usa o mesmo contador do app adulto (src/jump-counter.js).
import { novoCodigo, retirar, sincronizar } from './registro.js';
import { JumpCounter } from '../../src/jump-counter.js';
import { BICHOS, W as LARG, H as ALT, bicho, ovo, orelhas, mundo, el } from './desenho.js';
import * as cam from './camera.js';
import { dados, salvar, apagarTudo, acabouPorHoje, somar, semana, criarSenha, senhaCerta } from './progresso.js';

const $ = (i) => document.getElementById(i), TAU = Math.PI * 2;
const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
const META = 100;
const VERSAO_TERMO = 'kids-1.2'; // ao mudar, o Kids pede uma nova autorização antes de a criança continuar
const OMBRO_E = 11, OMBRO_D = 12, QUADRIL_E = 23, QUADRIL_D = 24, ORELHA_E = 7, ORELHA_D = 8;

// ---------- som ----------
let ac = null;
function nota(f, d = 0.12, q = 0) {
  if (!dados.som || !ac) return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + q;
  o.type = 'triangle';
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(f * 1.25, t + d);
  g.gain.setValueAtTime(0.2, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + d);
  o.connect(g).connect(ac.destination);
  o.start(t); o.stop(t + d);
}
function ligarSom() { // o celular só libera som depois de um toque
  try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch {}
}
const festa = () => [523, 659, 784, 1047].forEach((f, i) => nota(f, 0.22, i * 0.09));

// ---------- telas ----------
const TELAS = ['tAceite', 'tAmigos', 'tSenha', 'tPais', 'tJogo'];
function abrir(id) {
  for (const t of TELAS) $(t).hidden = t !== id;
  scrollTo(0, 0);
  if (id === 'tAmigos') mostrarAmigos();
  if (id === 'tPais') mostrarPais();
  if (id === 'tSenha') { $('pSenha').value = ''; $('senhaErro').textContent = ''; $('pSenha').focus(); }
}

function mostrarAmigos(aviso = '') {
  const parou = acabouPorHoje();
  $('oi').textContent = parou ? `Até amanhã, ${dados.apelido}!` : `Oi, ${dados.apelido}! Quem vai pular com você?`;
  $('amigosTxt').textContent = aviso || (parou ? 'As missões de hoje acabaram. Seus amigos foram descansar.' : 'Escolha um ovo. Com 30 pulos o bicho nasce.');
  $('ovos').replaceChildren(...BICHOS.map((b) => {
    const nasceu = dados.bichos.includes(b.id), bt = document.createElement('button'), k = document.createElement('canvas');
    bt.type = 'button';
    bt.dataset.bicho = b.id;
    bt.disabled = parou;
    k.width = 300; k.height = 260;
    const nome = document.createElement('b'), txt = document.createElement('small');
    nome.textContent = b.nome;
    txt.textContent = nasceu ? b.f : 'Nasce com 30 pulos';
    bt.append(k, nome, txt);
    bt.onclick = () => jogar(b);
    const c = k.getContext('2d');
    c.scale(2, 2);
    if (nasceu) { el(c, 75, 122, 38, 6, 'rgba(20,38,74,.15)'); bicho(c, b, 75, 122, b.id === 'coelho' ? 0.68 : 0.8); } else noOvo(c, b);
    return bt;
  }));
}
function noOvo(c, b) { // o bicho espiando de dentro da casca
  c.save(); c.beginPath(); c.rect(0, 0, 150, 84); c.clip(); bicho(c, b, 75, 128, b.id === 'coelho' ? 0.71 : 0.82); // as orelhas da coelha são altas
  c.restore();
  c.save(); c.beginPath(); c.moveTo(0, 130);
  for (const p of [[0, 86], [36, 86], [47, 76], [58, 88], [69, 76], [80, 88], [91, 76], [102, 88], [113, 80], [150, 86], [150, 130]]) c.lineTo(...p);
  c.clip(); ovo(c, b, 75, 125, 0.96); c.restore();
}

function mostrarPais() {
  for (const b of $('limite').children) b.setAttribute('aria-checked', +b.dataset.v === dados.limite);
  $('oAgua').checked = dados.agua;
  $('oSom').checked = dados.som;
  $('apagar').textContent = 'Retirar e apagar tudo';
  $('oApelido').value = dados.apelido;
  $('oAceite').textContent = `Autorizado em ${new Date(dados.aceite.em).toLocaleString('pt-BR')}, termo versão ${dados.aceite.versao}.`;
  $('oCodigo').textContent = dados.aceite.codigo;
  const s = semana(), max = Math.max(100, ...s.map((d) => d.pulos));
  $('dias').replaceChildren(...s.map((d) => {
    const x = document.createElement('div'), i = document.createElement('i');
    i.style.height = Math.round(d.pulos / max * 80) + 'px';
    x.append(String(d.pulos), i, d.letra);
    return x;
  }));
}

$('fAceite').onsubmit = async (ev) => {
  ev.preventDefault();
  const apelido = $('cApelido').value.trim();
  if (!apelido) return $('cApelido').focus();
  // nova autorização com senha já criada: só quem sabe a senha autoriza (a criança não pode trocar a senha por aqui)
  if (dados.senha && !(await senhaCerta($('cSenha').value))) { $('naoTxt').textContent = 'Use a senha dos pais que você já criou.'; return; }
  dados.apelido = apelido;
  if (!dados.senha) await criarSenha($('cSenha').value);
  dados.aceite = { em: new Date().toISOString(), versao: VERSAO_TERMO, codigo: novoCodigo() };
  salvar();
  sincronizar();
  ev.target.reset();
  abrir('tAmigos');
};
let tentativas = 0, esperaAte = 0;
$('fSenha').onsubmit = async (ev) => {
  ev.preventDefault();
  if (Date.now() < esperaAte) { $('senhaErro').textContent = 'Muitas tentativas. Espere um minuto.'; return; }
  if (await senhaCerta($('pSenha').value)) { tentativas = 0; return abrir('tPais'); }
  if (++tentativas >= 5) { tentativas = 0; esperaAte = Date.now() + 60000; }
  $('senhaErro').textContent = 'Senha errada.';
  $('pSenha').value = '';
};
$('irPais').onclick = () => abrir('tSenha');
document.querySelectorAll('.volta').forEach((b) => { b.onclick = () => abrir('tAmigos'); });
$('limite').onclick = (ev) => { const v = +ev.target.dataset.v; if (v) { dados.limite = v; salvar(); mostrarPais(); } };
$('oAgua').onchange = (ev) => { dados.agua = ev.target.checked; salvar(); };
$('oSom').onchange = (ev) => { dados.som = ev.target.checked; salvar(); };
$('oApelido').onchange = (ev) => { const v = ev.target.value.trim(); if (v) { dados.apelido = v; salvar(); } else ev.target.value = dados.apelido; };
$('agoraNao').onclick = () => { $('fAceite').reset(); $('naoTxt').textContent = 'Tudo bem. O Kids só abre com a sua autorização.'; };
$('baixar').onclick = () => {
  const { sal, senha, ...visiveis } = dados, a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(visiveis, null, 2)], { type: 'application/json' }));
  a.download = 'ronald-jump-kids.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
$('apagar').onclick = async () => { // dois toques, para não apagar sem querer
  if ($('apagar').textContent === 'Retirar e apagar tudo') { $('apagar').textContent = 'Tocar de novo para apagar'; return; }
  retirar(dados.aceite.codigo);
  apagarTudo();
  dados.aceite = null; // a retirada vai antes de tudo; se faltar internet, só o código fica guardado até conseguir
  await Promise.race([sincronizar(), new Promise((ok) => setTimeout(ok, 3000))]);
  location.reload();
};

// ---------- jogo ----------
const cv = $('cv'), c = cv.getContext('2d');
let sessao = 0, b = BICHOS[0], fase = '', contador = null, n = 0, guardados = 0;
let pose = null, poseT = 0, ultimoVT = -1, proximaDet = 0, custoDet = 30, quadroT = 0;
let okDesde = 0, vistoT = 0, saltoT = -1e4, nasceuT = -1e4, giganteT = 0, modo = '', modoT = 0, confetes = [], trava = null, religando = false;

function aviso(txt, tipo = '') {
  if ($('msg').textContent !== txt) $('msg').textContent = txt;
  $('msg').className = tipo;
}
function faixa(txt) {
  const f = $('faixa');
  f.textContent = txt;
  f.classList.remove('v');
  void f.offsetWidth; // reinicia a animação
  f.classList.add('v');
}
function soltarConfete(q) {
  if (calmo) return;
  const w = innerWidth, h = innerHeight;
  for (let i = 0; i < q; i++) confetes.push({ x: w / 2, y: h * 0.45, vx: (Math.random() - 0.5) * w / 38, vy: -Math.random() * 11 - 2, g: Math.random() * 6, k: ['#ffd43b', '#ff7a2f', '#35c9d6', '#fff', '#ff6f9c'][i % 5], r: 6 + Math.random() * 8 });
}
function placar() {
  $('n').textContent = n;
  $('prog').style.width = n + '%';
  document.querySelectorAll('.trilha b').forEach((x) => { x.style.left = x.dataset.m + '%'; x.classList.toggle('on', n >= +x.dataset.m); });
}
function faltam() {
  const alvo = [10, 30, 50, 100].find((a) => a > n), q = alvo - n;
  if (!alvo) return '';
  const para = { 10: 'o ovo rachar', 30: 'nascer', 50: 'as orelhas', 100: 'o salto gigante' }[alvo];
  return `${q === 1 ? 'Falta 1 pulo' : `Faltam ${q} pulos`} para ${para}`;
}

async function jogar(escolhido) {
  if (acabouPorHoje()) return;
  const s = ++sessao;
  ligarSom();
  b = escolhido;
  contador = new JumpCounter({ up: 0.05 });
  n = guardados = 0; pose = null; ultimoVT = -1; okDesde = 0; modo = ''; saltoT = nasceuT = -1e4; confetes = []; religando = false;
  fase = 'carregando';
  $('fim').hidden = true;
  $('faixa').classList.remove('v');
  $('placar').hidden = false;
  abrir('tJogo');
  placar();
  aviso('Preparando a câmera…');
  requestAnimationFrame(() => quadro(s));
  try {
    await cam.ligar();
    if (s !== sessao) return;
    await cam.carregar();
  } catch (e) {
    if (s !== sessao) return;
    sair();
    mostrarAmigos(e && e.name === 'NotAllowedError' ? 'A câmera está bloqueada. Peça para um adulto liberar a câmera nas configurações.' : 'Não consegui ligar a câmera. Chame um adulto e tente de novo.');
    return;
  }
  if (s !== sessao) return;
  quadroT = performance.now();
  fase = 'posicao';
  try { trava = await navigator.wakeLock.request('screen'); } catch {}
  if (s !== sessao) soltarTrava();
}
function soltarTrava() { if (trava) trava.release().catch(() => {}); trava = null; }
function guardar(missao = 0) { // soma só o que ainda não foi guardado
  if (n > guardados || missao) somar(n - guardados, missao);
  guardados = n;
}
function sair() {
  guardar();
  sessao++;
  fase = '';
  cam.desligar();
  soltarTrava();
  abrir('tAmigos');
}
$('sair').onclick = sair;
$('outro').onclick = sair;

function pulou(agora) {
  n++;
  saltoT = agora;
  nota([392, 440, 523, 587, 659][n % 5]);
  if (n === 10) { faixa('O ovo rachou!'); soltarConfete(30); festa(); }
  if (n === 30) {
    if (!dados.bichos.includes(b.id)) { dados.bichos.push(b.id); salvar(); }
    nasceuT = agora;
    faixa(`Nasceu ${b.art} ${b.nome}!`); soltarConfete(80); festa();
  }
  if (n === 50) { faixa('Você ganhou as orelhas!'); soltarConfete(70); festa(); }
  if (n === META) {
    guardar(1);
    fase = 'gigante'; giganteT = agora;
    $('placar').hidden = true;
    faixa('Salto gigante!'); soltarConfete(90);
    for (let i = 0; i < 12; i++) nota(330 * 1.09 ** i, 0.2, i * 0.1);
  }
  placar();
}
function terminar() {
  fase = 'fim';
  const parou = acabouPorHoje();
  $('fimP').textContent = (dados.agua ? 'Beba água e descanse.' : 'Hora de descansar.') + (parou ? ' Seus amigos esperam você amanhã.' : '');
  $('outro').textContent = parou ? 'Ver meus amigos' : 'Voltar para os amigos';
  $('fim').hidden = false;
  cam.desligar();
  soltarTrava();
}

const visivel = (lm, i, min) => !!lm[i] && (lm[i].visibility ?? 1) > min;
// Lê a pose: a criança está no lugar certo? Devolve a altura do tronco, que é o que o contador acompanha.
function lerCorpo(lm, vw, vh) {
  const valendo = fase === 'valendo', min = valendo ? 0.25 : 0.4;
  if (!lm) return { ok: false, dica: 'Fique de frente para a câmera' };
  const ombros = visivel(lm, OMBRO_E, min) && visivel(lm, OMBRO_D, min), quadril = visivel(lm, QUADRIL_E, min) && visivel(lm, QUADRIL_D, min);
  if (!ombros) return { ok: false, dica: 'Fique de frente para a câmera' };
  const a = lm[OMBRO_E], d = lm[OMBRO_D], larg = Math.hypot((a.x - d.x) * vw, (a.y - d.y) * vh) / vh;
  const borda = valendo ? 0.01 : 0.02, dentro = Math.min(a.x, d.x) > borda && Math.max(a.x, d.x) < 1 - borda;
  if (!dentro) return { ok: false, dica: 'Venha para o meio da tela' };
  if (!valendo && (!quadril || larg > 0.42)) return { ok: false, dica: 'Dê uns passos para trás' };
  if (larg < 0.05) return { ok: false, dica: 'Chegue mais perto' };
  const sy = (a.y + d.y) / 2;
  if (!quadril) return { ok: true, modo: 'ombros', y: sy, escala: larg * 1.3 };
  const q = lm[QUADRIL_E], r = lm[QUADRIL_D], hy = (q.y + r.y) / 2;
  return { ok: true, modo: 'tronco', y: (sy + hy) / 2, escala: Math.hypot(((a.x + d.x) - (q.x + r.x)) / 2 * vw, (sy - hy) * vh) / vh };
}
function acompanhar(corpo, agora) {
  if (fase === 'posicao') {
    if (!corpo.ok) { okDesde = 0; aviso(corpo.dica, 'fora'); return; }
    okDesde = okDesde || agora;
    aviso('Aí mesmo!', 'pronto');
    if (agora - okDesde > 700) { fase = 'valendo'; modo = corpo.modo; contador.rebase(); vistoT = agora; faixa('Pode pular!'); nota(880, 0.3); aviso(faltam()); }
    return;
  }
  if (!corpo.ok) { if (agora - vistoT > 350) aviso('Volte para a tela!', 'fora'); return; }
  vistoT = agora;
  if (corpo.modo !== modo) { // o quadril sumiu ou voltou: espera firmar antes de trocar a medida
    modoT = modoT || agora;
    if (agora - modoT > 600) { modo = corpo.modo; modoT = 0; contador.rebase(); }
  } else {
    modoT = 0;
    if (contador.update(corpo.y, corpo.escala, agora).jumped) pulou(agora);
  }
  if (fase === 'valendo') aviso(faltam());
}

async function religar(s) {
  religando = true;
  aviso('Preparando a câmera…');
  try { await cam.ligar(); } catch { if (s === sessao) { sair(); mostrarAmigos('A câmera parou. Chame um adulto e tente de novo.'); } return; }
  if (s !== sessao) return cam.desligar();
  quadroT = performance.now(); ultimoVT = -1; contador.rebase();
  religando = false;
}

function quadro(s) {
  if (s !== sessao) return;
  requestAnimationFrame(() => quadro(s));
  const agora = performance.now(), w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, 1.5);
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const v = cam.video, vw = v.videoWidth, vh = v.videoHeight, jogando = fase === 'posicao' || fase === 'valendo';
  if (jogando && !religando && !document.hidden) {
    if (vw && v.currentTime !== ultimoVT) {
      quadroT = agora;
      if (agora >= proximaDet) {
        ultimoVT = v.currentTime;
        const lm = cam.detectar(agora);
        custoDet = custoDet * 0.8 + (performance.now() - agora) * 0.2;
        proximaDet = agora + Math.max(25, custoDet * 1.5); // sobra tempo para a tela não travar em celular lento
        if (lm) { pose = lm; poseT = agora; }
        acompanhar(lerCorpo(lm, vw, vh), agora);
      }
    }
    if (!cam.viva() || agora - quadroT > 2500) religar(s);
  }
  desenhar(agora, w, h, vw, vh);
}

// Leva um ponto da câmera (0 a 1) para a tela, já espelhado
function encaixe(w, h, vw, vh) {
  const e = Math.max(w / vw, h / vh), ox = (w - vw * e) / 2, oy = (h - vh * e) / 2;
  return { e, ox, oy, p: (q) => [w - (ox + q.x * vw * e), oy + q.y * vh * e] };
}
function desenharCamera(w, h, k, vw, vh) {
  c.save(); c.translate(w, 0); c.scale(-1, 1); c.drawImage(cam.video, k.ox, k.oy, vw * k.e, vh * k.e); c.restore();
}
function orelhasNaCabeca(k) {
  const e = k.p(pose[ORELHA_E]), d = k.p(pose[ORELHA_D]), larg = Math.hypot(e[0] - d[0], e[1] - d[1]);
  if (larg < 8) return;
  const [esq, dir] = e[0] < d[0] ? [e, d] : [d, e];
  c.save();
  c.translate((esq[0] + dir[0]) / 2, (esq[1] + dir[1]) / 2);
  c.rotate(Math.atan2(dir[1] - esq[1], dir[0] - esq[0]));
  // medido numa pessoa de frente: a cabeça tem 1,5 vez a distância entre os pontos das orelhas e o topo fica 1,2 vez acima deles
  c.scale(larg / 44, larg / 44);
  c.translate(0, -14);
  orelhas(c, b);
  c.restore();
}
function mundoNaTela(w, h, sobe) { // o desenho tem 390x700; aqui cobre qualquer tela, com o chão embaixo
  const e = Math.max(w / LARG, h / ALT);
  c.save(); c.translate((w - LARG * e) / 2, h - ALT * e); c.scale(e, e); mundo(c, b, sobe); c.restore();
}
function desenhar(agora, w, h, vw, vh) {
  const u = Math.min(w / 390, h / 700), chao = h - 26 * u;
  if (fase === 'gigante' || fase === 'fim') {
    const p = fase === 'fim' ? 1 : Math.min(1, (agora - giganteT) / 4200), sobe = Math.sin(Math.PI * p) * 800;
    mundoNaTela(w, h, sobe);
    const y = h * 0.5 + Math.sin(agora / 260) * 6;
    if (fase === 'gigante' && vw && pose) { // a criança vai para a lua dentro de um capacete
      const k = encaixe(w, h, vw, vh), [ax, ay] = k.p(pose[OMBRO_E]), [bx, by] = k.p(pose[OMBRO_D]);
      const larg = Math.max(30, Math.hypot(ax - bx, ay - by)), R = 88 * u, z = R / (larg * 1.25), cx = w * 0.36;
      c.save();
      c.beginPath(); c.arc(cx, y, R, 0, TAU); c.clip();
      c.translate(cx, y); c.scale(z, z); c.translate(-(ax + bx) / 2, -((ay + by) / 2 - larg * 0.35));
      desenharCamera(w, h, k, vw, vh);
      orelhasNaCabeca(k);
      c.restore();
      c.strokeStyle = '#fff'; c.lineWidth = 10 * u; c.beginPath(); c.arc(cx, y, R + 3 * u, 0, TAU); c.stroke();
      bicho(c, b, w * 0.76, y + 80 * u, 1.05 * u, 1);
      if (p >= 1) terminar();
    } else {
      bicho(c, b, w / 2, h * 0.6, 1.5 * u, 0);
      if (fase === 'gigante' && p >= 1) terminar();
    }
  } else {
    if (vw && !religando) {
      const k = encaixe(w, h, vw, vh);
      desenharCamera(w, h, k, vw, vh);
      if (n >= 50 && pose && agora - poseT < 600) orelhasNaCabeca(k);
    } else mundoNaTela(w, h, 0);
    // o ovo ou o bicho fica no canto, no ritmo dos pulos
    const q = Math.min(1, (agora - saltoT) / 400), alt = q < 1 ? 4 * q * (1 - q) : 0, x = w - 62 * u;
    el(c, x, chao, (48 - alt * 12) * u, 8 * u, 'rgba(20,38,74,.35)');
    if (n >= 30) {
      const g = Math.min(1, (agora - nasceuT) / 500), z = g < 1 ? 0.3 + g * 0.7 + Math.sin(g * Math.PI) * 0.3 : 1;
      bicho(c, b, x, chao - alt * 60 * u, 1.15 * u * z, alt);
    } else ovo(c, b, x, chao, 1.15 * u, n >= 10, q < 1 ? Math.sin(q * TAU * 1.5) * 0.13 * (1 - q) : 0);
  }
  confetes = confetes.filter((k) => k.y < h + 20);
  for (const k of confetes) {
    k.x += k.vx; k.y += k.vy; k.vy += 0.35; k.vx *= 0.985; k.g += 0.15;
    c.save(); c.translate(k.x, k.y); c.rotate(k.g); c.fillStyle = k.k; c.fillRect(-k.r / 2, -k.r / 3, k.r, k.r * 0.66); c.restore();
  }
}
// Fechou ou trocou de app: guarda os pulos e solta a câmera. Na volta, a câmera religa sozinha.
addEventListener('pagehide', () => guardar());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { guardar(); cam.desligar(); }
});

const autorizado = !!dados.aceite && dados.aceite.versao === VERSAO_TERMO;
$('cApelido').value = dados.apelido;
abrir(autorizado ? 'tAmigos' : 'tAceite');
sincronizar();
addEventListener('online', () => sincronizar());
if (autorizado) setTimeout(() => cam.carregar().catch(() => {}), 1500); // adianta o detector
