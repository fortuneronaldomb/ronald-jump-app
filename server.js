// Servidor do Ronald Jump: entrega o app (PWA) e guarda o ranking mundial.
// Sem dependências externas. Rode com: npm start
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUB = path.join(ROOT, 'public');
// Onde ficam os dados (contas, treinos, fotos). No Railway, o Volume anexado define RAILWAY_VOLUME_MOUNT_PATH: usamos
// essa pasta sozinhos, então não depende de lembrar de configurar DATA_DIR.
const EM_RAILWAY = Object.keys(process.env).some(k => k.startsWith('RAILWAY_')); // qualquer variável do Railway
// Descobre discos de verdade (volumes) montados no contêiner, mesmo que o nome da variável mude ou que o caminho não seja /data.
function volumesMontados() {
  try {
    const out = [];
    for (const linha of fs.readFileSync(process.env.RJ_MOUNTINFO || '/proc/self/mountinfo', 'utf8').split('\n')) {
      const [pre, pos] = linha.split(' - '); if (!pos) continue;
      const campos = pre.split(' '), ponto = (campos[4] || '').replace(/\\040/g, ' '), tipo = pos.split(' ')[0];
      if (!ponto || ponto === '/' || /^\/(proc|sys|dev|run|etc|nix|usr|lib|lib64|bin|sbin|root|var\/run)(\/|$)/.test(ponto)) continue;
      if (/^(overlay|proc|sysfs|tmpfs|devtmpfs|devpts|mqueue|cgroup2?|securityfs|debugfs|shm|squashfs|fuse\.lxcfs)$/.test(tipo)) continue;
      try { if (fs.statSync(ponto).isDirectory()) out.push(ponto); } catch {}
    }
    return out;
  } catch { return []; }
}
const MONTADOS = volumesMontados();
const VOLUME = process.env.RAILWAY_VOLUME_MOUNT_PATH || (EM_RAILWAY ? (MONTADOS.find(m => m === '/data') || (MONTADOS.length === 1 ? MONTADOS[0] : '')) : '');
const dentroDe = (a, b) => { const r = path.relative(path.resolve(b), path.resolve(a)); return r === '' || (!r.startsWith('..') && !path.isAbsolute(r)); };
// No Railway, se existe um volume, os dados vão para ele, mesmo que DATA_DIR aponte para outro lugar (que seria apagado a cada publicação).
const DATA_DIR = (EM_RAILWAY && VOLUME) ? (process.env.DATA_DIR && dentroDe(process.env.DATA_DIR, VOLUME) ? process.env.DATA_DIR : VOLUME) : (process.env.DATA_DIR || path.join(ROOT, 'data'));
const DATA_DIR_IGNORADO = EM_RAILWAY && VOLUME && process.env.DATA_DIR && !dentroDe(process.env.DATA_DIR, VOLUME);
let RELEASE = ''; try { RELEASE = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version || ''; } catch {}
const NO_AR_DESDE = new Date().toISOString();
// Identificação da versão que está de fato no servidor: lida dos próprios arquivos, não de um número digitado.
const ARQS_BUILD = ['app.js', 'entrar.js', 'style.css', 'boot.js', 'config.js'];
const achar = nome => [path.join(PUB, nome), path.join(ROOT, nome)].find(f => { try { return fs.statSync(f).isFile(); } catch { return false; } });
let bCache = { chave: '', id: '', versao: 0 };
function infoBuild() { // muda sempre que qualquer arquivo do app mudar; serve para renovar o cache dos celulares sem depender de ninguém lembrar de subir o número
  const fs_ = ARQS_BUILD.map(achar), chave = fs_.map(f => { try { const st = fs.statSync(f); return f + st.mtimeMs + ':' + st.size; } catch { return 'x'; } }).join('|');
  if (chave !== bCache.chave) {
    const h = crypto.createHash('sha1'); let versao = 0;
    for (const f of fs_) { try { const b = fs.readFileSync(f); h.update(b); if (path.basename(f) === 'app.js') { const m = /VERSAO = (\d+)/.exec(b.toString('utf8', 0, 400000)); if (m) versao = +m[1]; } } catch {} }
    bCache = { chave, id: h.digest('hex').slice(0, 10), versao };
  }
  return bCache;
}
const PORT = process.env.PORT || 3000;
const FLAT = !fs.existsSync(path.join(PUB, 'index.html')); // sem public/index.html = modo "plano" (upload sem pastas no site do GitHub). Não basta olhar a pasta: o modelo é baixado em public/model/, que continua lá quando o servidor reinicia
// Moedas do treino: 1 a cada 10 saltos mais o bônus de cada marca. A mesma conta existe em src/moedas.js: mude nos dois.
const BONUS_MOEDAS = [[50, 5], [100, 10], [200, 20], [300, 30], [500, 50], [1000, 100]];
const moedasDe = saltos => Math.floor(saltos / 10) + BONUS_MOEDAS.reduce((s, [n, b]) => s + (saltos >= n ? b : 0), 0);
const VERSAO_APP = 42;
// O que mudou nesta versão (aparece no app quando há atualização). Atualize a cada versão nova.
const NOVIDADES = ['No Perfil, veja a situação da sua assinatura e como cancelar', 'Treino mais limpo: sem linhas em cima do corpo, com o número de pulos maior e a corda também no Tudo junto', 'Contrato e privacidade mais claros: você escolhe se guarda o peso e se aparece no ranking', 'Ao finalizar e compartilhar o treino, aparecem os saltos, agachamentos e flexões que você fez', 'A contagem agora fica ao lado, sem cobrir você. No Tudo junto, pulos, agachamentos e flexões aparecem juntos', 'Visual novo: escolha o tema no Perfil (Noite, Azul Ronald ou Brasa)', 'Conte agachamentos, rosca de bíceps e flexões, ou faça o treino Tudo junto', 'Troque o fundo do treino: pule em Paris, em Paris à noite ou em Londres', 'Moedas: 1 a cada 10 saltos, com bônus de 50 a 1.000. Seus treinos antigos já contam', 'Grave o treino em vídeo, com o contador na tela', 'Compartilhe o app com os amigos pelo Perfil'];
const MODEL_FILE = path.join(PUB, 'model', 'pose_landmarker_lite.task');
const MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task';

// ---- modelo de detecção do corpo: baixa uma vez e serve do mesmo domínio
async function ensureModel() {
  if (fs.existsSync(MODEL_FILE) && fs.statSync(MODEL_FILE).size > 1e6) return;
  try {
    const r = await fetch(MODEL_URL);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    fs.mkdirSync(path.dirname(MODEL_FILE), { recursive: true });
    fs.writeFileSync(MODEL_FILE, Buffer.from(await r.arrayBuffer()));
    console.log('Modelo de pose baixado.');
  } catch (e) { console.warn('Não consegui baixar o modelo agora (o app tentará direto do Google):', e.message); }
}
if (!process.env.SKIP_MODEL) ensureModel();

// ---- dados (arquivos JSON em DATA_DIR). Em produção use um volume ou, melhor, um banco (Postgres/Supabase).
fs.mkdirSync(DATA_DIR, { recursive: true });
// O dado só é "durável" se estiver num disco que sobrevive às publicações. Sinais: volume do Railway, marcador que já existia
// antes deste boot (sobreviveu a um reinício), fora do Railway, ou confirmação manual (DADOS_PERSISTENTES=1).
const MARCADOR = path.join(DATA_DIR, '.rj-marcador');
const marcadorJaExistia = fs.existsSync(MARCADOR);
try { if (!marcadorJaExistia) fs.writeFileSync(MARCADOR, new Date().toISOString()); } catch {}
const noVolume = !!VOLUME && dentroDe(DATA_DIR, VOLUME);
let discoCriadoEm = ''; try { discoCriadoEm = fs.readFileSync(MARCADOR, 'utf8').trim(); } catch {}
const DURAVEL = !EM_RAILWAY || noVolume || marcadorJaExistia || process.env.DADOS_PERSISTENTES === '1';
const ONDE = !EM_RAILWAY ? 'local' : noVolume ? 'volume' : marcadorJaExistia ? 'disco que sobreviveu a reinício' : 'TEMPORARIO';
if (!DURAVEL) console.error('\n!!! ATENÇÃO: os dados estão num disco TEMPORÁRIO do Railway e serão APAGADOS a cada publicação.\n!!! Crie um Volume no serviço (caminho /data). Novos cadastros ficam bloqueados até lá (para ninguém perder a conta).\n');
else console.log('Dados em: ' + DATA_DIR + ' (' + ONDE + ')');
if (DATA_DIR_IGNORADO) console.warn('Aviso: DATA_DIR apontava para fora do volume; usando o volume ' + VOLUME + ' para não perder contas.');

const BACKUPS = path.join(DATA_DIR, 'backups');
function espacoDisco() { // quanto do disco dos dados (volume) já está ocupado
  try { const st = fs.statfsSync(DATA_DIR), total = st.blocks * st.bsize, livre = st.bavail * st.bsize; return { livreMB: Math.round(livre / 1048576), totalMB: Math.round(total / 1048576), usadoPct: total ? Math.round((1 - livre / total) * 100) : 0 }; }
  catch { return null; }
}
setInterval(() => { const d = espacoDisco(); if (d && d.usadoPct >= 85) console.error('!!! ATENÇÃO: o disco dos dados está ' + d.usadoPct + '% cheio (' + d.livreMB + ' MB livres). Aumente o Volume no Railway.'); }, 36e5).unref();
const carregarArquivo = (alvo) => JSON.parse(fs.readFileSync(alvo, 'utf8'));
function load(n, d) {
  const alvo = path.join(DATA_DIR, n);
  if (!fs.existsSync(alvo)) return d;
  try { return carregarArquivo(alvo); } catch (e) {
    // arquivo corrompido: guarda uma cópia para análise (não deixa ser sobrescrito) e tenta o backup mais recente
    try { fs.renameSync(alvo, alvo + '.corrompido-' + Date.now()); } catch {}
    console.error('!!! ' + n + ' estava corrompido; tentando o backup mais recente.');
    try { const dias = fs.readdirSync(BACKUPS).sort().reverse(); for (const dia of dias) { const c = path.join(BACKUPS, dia, n); if (fs.existsSync(c)) return carregarArquivo(c); } } catch {}
    return d;
  }
}
// Gravação segura: escreve num arquivo temporário e troca de nome (nunca deixa o arquivo pela metade) e grava tudo ao desligar.
const gets = {}, timers = {}, sujo = new Set();
function gravarAgora(n) {
  if (!gets[n]) return;
  const alvo = path.join(DATA_DIR, n), tmp = alvo + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(gets[n]()), { mode: 0o600 }); fs.renameSync(tmp, alvo); sujo.delete(n);
}
const persist = (n, get) => { gets[n] = get; sujo.add(n); clearTimeout(timers[n]); timers[n] = setTimeout(() => { try { gravarAgora(n); } catch (e) { console.error('Falha ao gravar ' + n + ':', e.message); } }, 1200); };
function desligar() { for (const n of [...sujo]) { try { gravarAgora(n); } catch {} } process.exit(0); }
process.on('SIGTERM', desligar); process.on('SIGINT', desligar);
const FOTOS = path.join(DATA_DIR, 'fotos'); fs.mkdirSync(FOTOS, { recursive: true });
const arqFoto = u => path.join(FOTOS, u.id + '.jpg');
let scores = load('scores.json', []);   // {id: userId, secs, jumps, ts, pub}
let users = load('users.json', []);     // {id,email,name,country,kg,salt,hash,created}
let sessions = load('sessions.json', {}); // sha256(token) -> {uid, exp}
let compras = load('compras.json', {});   // e-mail do comprador -> {transacao, produto, status, tipo, ate, evento, atualizado} (vem da Hotmart)
const saveCompras = () => persist('compras.json', () => compras);
// Toda mudança passa por saveScores/saveUsers: o número de versão avisa os índices abaixo que precisam ser refeitos.
let verS = 0, verU = 0;
const saveScores = () => { verS++; persist('scores.json', () => scores); };
const saveUsers = () => { verU++; persist('users.json', () => users); };
// Índices em memória: achar uma conta ou os treinos de alguém sem percorrer a lista inteira a cada pedido (importante com muitos usuários).
let iu = { v: -1 }, is = { v: -1, m: new Map() };
function idxU() {
  if (iu.v !== verU) { const byId = new Map(), byPid = new Map(), byEmail = new Map(); for (const u of users) { byId.set(u.id, u); byPid.set(pidDe(u), u); byEmail.set(u.email, u); } iu = { v: verU, byId, byPid, byEmail }; }
  return iu;
}
function idxS() {
  if (is.v !== verS) { const m = new Map(); for (const x of scores) { let a = m.get(x.id); if (!a) m.set(x.id, a = []); a.push(x); } is = { v: verS, m }; }
  return is.m;
}
const treinosDe = uid => idxS().get(uid) || [];
const EXERCICIOS = new Set(['agachamento', 'rosca', 'flexao']); // guardados com jumps: 0 e reps: N, para não somarem no ranking de saltos
const cargaOk = c => (+c > 0 && +c <= 100 ? { carga: Math.round(+c * 10) / 10 } : {});
function addScore(x) { const m = idxS(); scores.push(x); saveScores(); let a = m.get(x.id); if (!a) m.set(x.id, a = []); a.push(x); is.v = verS; }
const saveSessions = () => persist('sessions.json', () => { const n = Date.now(); for (const k in sessions) if (sessions[k].exp < n) delete sessions[k]; return sessions; });

// Cópia diária dos dados (guarda 14 dias) dentro do mesmo disco. Protege contra erro e arquivo corrompido.
function backupDiario() {
  try {
    if (!users.length && !scores.length) return;
    const dia = new Date().toISOString().slice(0, 10), pasta = path.join(BACKUPS, dia);
    fs.mkdirSync(pasta, { recursive: true });
    for (const n of ['users.json', 'scores.json', 'compras.json', 'kids-aceites.json']) if (fs.existsSync(path.join(DATA_DIR, n))) fs.copyFileSync(path.join(DATA_DIR, n), path.join(pasta, n));
    for (const velho of fs.readdirSync(BACKUPS).sort().slice(0, -14)) fs.rmSync(path.join(BACKUPS, velho), { recursive: true, force: true });
  } catch (e) { console.error('Backup diário falhou:', e.message); }
}
setTimeout(backupDiario, 5000).unref(); setInterval(backupDiario, 6 * 36e5).unref();

const scrypt = (pw, salt) => new Promise((ok, no) => crypto.scrypt(pw, salt, 64, (e, k) => e ? no(e) : ok(k)));
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const clean = (s, n) => String(s ?? '').replace(/[<>&"'`\u0000-\u001f]/g, '').trim().slice(0, n);
const hits = new Map();
function limited(key, max, ms) {
  const now = Date.now(), arr = (hits.get(key) || []).filter(t => now - t < ms);
  arr.push(now); hits.set(key, arr); return arr.length > max;
}
setInterval(() => { const n = Date.now(); for (const [k, v] of hits) if (!v.some(t => n - t < 36e5)) hits.delete(k); }, 6e5).unref();

const log = (ev, ip, extra = '') => console.log(JSON.stringify({ t: new Date().toISOString(), ev, ip, extra }));
const COMUNS = new Set(['12345678', '123456789', '1234567890', 'password', 'password1', 'senha123', 'senha1234', 'qwerty123', 'qwertyuiop', '11111111', '00000000', 'abc12345', 'iloveyou', 'admin123', 'ronaldjump', 'ronald123', '123123123', 'brasil123', 'senha@123', 'mudar123', 'senha1234567']);
function senhaFraca(pw, email) {
  if (pw.length < 8 || pw.length > 128) return 'A senha precisa ter de 8 a 128 caracteres.';
  if (!/[A-Za-z]/.test(pw) || !/[0-9]/.test(pw)) return 'A senha precisa ter letras e números.';
  if (/(0123|1234|2345|3456|4567|5678|6789|abcd|qwer)/i.test(pw) || /(.)\1{3,}/.test(pw)) return 'Evite sequências (1234, abcd) e caracteres repetidos.';
  const low = pw.toLowerCase(), local = String(email || '').split('@')[0];
  if (COMUNS.has(low) || low === email || (local.length >= 4 && low.includes(local))) return 'Escolha uma senha menos óbvia (não use e-mail, sequências ou senhas comuns).';
  return null;
}
const ORIGENS = new Set(['capacitor://localhost', 'ionic://localhost', 'https://localhost', 'http://localhost', ...(process.env.ALLOWED_ORIGINS || '').split(',').map(x => x.trim()).filter(Boolean)]);
const CSP = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; font-src 'self'; connect-src 'self' https://storage.googleapis.com; worker-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
function seguranca(res, https) {
  res.setHeader(process.env.CSP_MODE === 'report' ? 'Content-Security-Policy-Report-Only' : 'Content-Security-Policy', CSP);
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(), geolocation=(), payment=()');
  if (https) res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
}

// ---- contrato e LGPD. A versão que vale é a escrita em contrato.html (meta contrato-versao): ao mudar o texto de forma
// importante, aumente o número lá e o app pede um novo aceite a todos. O código identifica o texto exato que a pessoa viu.
const lerDoc = nome => { try { return fs.readFileSync(achar(nome), 'utf8'); } catch { return ''; } };
const DOC_CONTRATO = lerDoc('contrato.html'), DOC_PRIVACIDADE = lerDoc('privacidade.html');
const CONTRATO = { versao: (/name="contrato-versao" content="([^"]+)"/.exec(DOC_CONTRATO) || [])[1] || '', codigo: crypto.createHash('sha256').update(DOC_CONTRATO + DOC_PRIVACIDADE).digest('hex').slice(0, 16) };
const ultimoAceite = u => (u.aceites && u.aceites[u.aceites.length - 1]) || null;
const pesoOk = u => { const a = ultimoAceite(u); return a ? a.peso : true; }; // contas antigas: vale o aceite antigo, que incluía o peso, até responderem de novo
function erroAceite(a) {
  if (!a || a.maior18 !== true || a.contrato !== true) return 'Para continuar, confirme que tem 18 anos ou mais e aceite o contrato.';
  if (a.versao !== CONTRATO.versao) return 'O contrato foi atualizado. Feche e abra o app para ler a versão nova.';
  if (typeof a.peso !== 'boolean' || typeof a.ranking !== 'boolean') return 'Responda às perguntas sobre o peso e o ranking.';
  return null;
}
// Cópia do texto exato de cada versão aceita, guardada junto com os dados: sem ela não dá para mostrar depois o que a pessoa leu.
const TEXTOS = path.join(DATA_DIR, 'contratos');
const arqTexto = codigo => path.join(TEXTOS, codigo + '.json');
function arquivarTexto(d) {
  if (fs.existsSync(arqTexto(d.codigo))) return;
  fs.mkdirSync(TEXTOS, { recursive: true });
  fs.writeFileSync(arqTexto(d.codigo) + '.tmp', JSON.stringify(d), { mode: 0o600 }); fs.renameSync(arqTexto(d.codigo) + '.tmp', arqTexto(d.codigo));
}
function lerTexto(codigo) {
  if (codigo === CONTRATO.codigo) return { ...CONTRATO, contrato: DOC_CONTRATO, privacidade: DOC_PRIVACIDADE };
  try { return /^[a-f0-9]{16}$/.test(codigo) ? carregarArquivo(arqTexto(codigo)) : null; } catch { return null; }
}
const listarTextos = () => { try { return fs.readdirSync(TEXTOS).filter(f => /^[a-f0-9]{16}\.json$/.test(f)).map(f => carregarArquivo(path.join(TEXTOS, f))); } catch { return []; } };
function registrarAceite(u, { versao, codigo, peso, ranking }, via) { // guarda cada escolha com data: é a prova do consentimento (LGPD, art. 8º, § 2º)
  if (via !== 'perfil') arquivarTexto({ ...CONTRATO, desde: Date.now(), contrato: DOC_CONTRATO, privacidade: DOC_PRIVACIDADE });
  u.ranking = ranking; if (!peso) u.kg = null;
  const l = u.aceites || (u.aceites = []); l.push({ versao, codigo, em: Date.now(), via, maior18: true, contrato: true, peso, ranking });
  if (l.length > 60) l.splice(1, l.length - 60); // mantém o primeiro e os mais recentes
}
// ---- autorizações dos responsáveis no Ronald Jump Kids. Registro sem nome: só um código sorteado no celular dos pais, a data e a
// versão do termo. Nada da criança nem dos pais chega aqui, e o endereço IP não é escrito junto com o código.
// KIDS_ORIGENS (opcional): endereços do Kids que podem registrar, separados por vírgula.
const KIDS_ORIGENS = new Set((process.env.KIDS_ORIGENS || 'https://ronald-jump-kids-teste-production.up.railway.app,https://kids.ronaldjump.com.br').split(',').map(x => x.trim()).filter(Boolean));
const KIDS_CODIGO = /^RJK(-[A-HJ-NP-Z2-9]{4}){3}$/, KIDS_GUARDA = 5 * 365.25 * 864e5; // guardado por 5 anos, como diz o termo do Kids
let kids = load('kids-aceites.json', []); // {codigo, versao, texto, em, recebido, retirado?}
const saveKids = () => persist('kids-aceites.json', () => kids);
function limparKids() { const n = kids.length, corte = Date.now() - KIDS_GUARDA; kids = kids.filter(k => k.em > corte); if (kids.length !== n) saveKids(); }
setTimeout(limparKids, 5000).unref(); setInterval(limparKids, 6 * 36e5).unref();
const versaoDoTexto = t => (/name="contrato-versao" content="([^"]+)"/.exec(t) || [])[1] || '';
const termos = new Map(); // origem -> {lido, versao, codigo, contrato}
async function termoKids(origem, versao) { // o termo é lido do próprio site do Kids e arquivado, para sempre dar para mostrar o que o responsável leu
  let t = termos.get(origem);
  if (!t || Date.now() - t.lido > (t.versao === versao ? 6e5 : 3e4)) {
    const r = await fetch(origem + '/termo.html', { signal: AbortSignal.timeout(15000), redirect: 'error' });
    const contrato = r.ok ? await r.text() : '';
    if (!versaoDoTexto(contrato).startsWith('kids-') || contrato.length > 3e5) throw new Error('termo');
    t = { lido: Date.now(), versao: versaoDoTexto(contrato), codigo: sha(contrato).slice(0, 16), contrato }; termos.set(origem, t);
  }
  if (t.versao === versao) { arquivarTexto({ versao, codigo: t.codigo, desde: Date.now(), contrato: t.contrato, privacidade: '' }); return t.codigo; }
  const antigo = listarTextos().filter(d => d.versao === versao).sort((a, b) => b.desde - a.desde)[0]; // celular que ficou sem internet e só enviou depois da troca do termo
  return antigo ? antigo.codigo : null;
}

function comprovante(u) { // o contrato completo com os dados do aceite no topo, para a pessoa guardar
  const quando = t => new Date(t).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }) + ' (horário de Brasília)', a = ultimoAceite(u), sim = v => v ? 'Sim' : 'Não';
  const aceito = u.aceites.find(x => x.versao === a.versao), texto = lerTexto(aceito.codigo);
  if (!texto) return null;
  const linhas = [['Nome no app', u.name], ['E-mail da conta', u.email], ['Aceito em', quando(aceito.em)], ['Versão do contrato', a.versao], ['Código do texto', aceito.codigo], ['Declarou ter 18 anos ou mais', 'Sim'], ['Autoriza guardar o peso', sim(a.peso)], ['Autoriza aparecer no ranking', sim(a.ranking)], ['Escolhas atualizadas em', quando(a.em)]];
  const caixa = '<h2>Comprovante de aceite</h2><table>' + linhas.map(([k, v]) => '<tr><th>' + k + '</th><td>' + escHtml(v) + '</td></tr>').join('') + '</table>';
  const politica = (/<main>([\s\S]*)<\/main>/.exec(texto.privacidade) || [])[1] || '';
  return texto.contrato.replace('<!--COMPROVANTE-->', () => caixa).replace('</main>', () => '<hr>' + politica + '</main>').replace(/href="\//g, 'href="' + APP_URL + '/');
}

const pidMemo = new Map();
const pidDe = u => { let v = pidMemo.get(u.id); if (!v) { v = sha('pid:' + u.id).slice(0, 16); pidMemo.set(u.id, v); } return v; }; // identificador público (não revela o id interno)
// ---- venda pela Hotmart (acesso pago)
// COBRANCA_ATIVA=1 no Railway liga a cobrança: só quem comprou (ou ganhou cortesia) consegue treinar e entrar no ranking.
// Sem essa variável o app continua grátis para todos, como hoje.
const COBRANCA_ATIVA = process.env.COBRANCA_ATIVA === '1';
const HOTMART_HOTTOK = process.env.HOTMART_HOTTOK || '';               // "Hottok" do painel da Hotmart (Ferramentas > Webhook)
const HOTMART_PRODUTOS = new Set((process.env.HOTMART_PRODUTO || '').split(',').map(x => x.trim()).filter(Boolean)); // id(s) do produto; vazio = aceita qualquer
const COMPRAR_URL = /^https:\/\//.test(process.env.COMPRAR_URL || '') ? process.env.COMPRAR_URL : ''; // link do checkout da Hotmart
const LIBERA = new Set(['PURCHASE_APPROVED', 'PURCHASE_COMPLETE']);
// Assinatura: o acesso vai até a próxima cobrança + alguns dias de folga, para a Hotmart tentar cobrar de novo um cartão recusado.
const FOLGA_DIAS = Math.min(Math.max(+(process.env.ASSINATURA_FOLGA_DIAS || 5) || 5, 0), 30);
// Quem já usava antes da cobrança continua de graça: vale para as contas criadas antes do dia em que COBRANCA_ATIVA=1 foi ligado
// pela primeira vez neste servidor (data guardada em cobranca-inicio.json). CONTAS_GRATIS_ANTES=AAAA-MM-DD troca a data; =nenhuma desliga.
const GRATIS_ANTES = (() => {
  const v = (process.env.CONTAS_GRATIS_ANTES || '').trim();
  if (/^nenhuma$/i.test(v)) return 0;
  if (Date.parse(v)) return Date.parse(v);
  if (!COBRANCA_ATIVA) return 0;
  const salvo = load('cobranca-inicio.json', null);
  if (salvo && +salvo.em) return +salvo.em;
  const em = Date.now(); persist('cobranca-inicio.json', () => ({ em, nota: 'Contas criadas antes desta data continuam de graça' })); return em;
})();
// Planos mostrados na página de venda e na tela de assinar. Preço e link vêm do Railway (Variables), fáceis de trocar sem mexer no código.
const linkOk = v => /^https:\/\//.test(v || '') ? v : '';
const PLANOS = [
  { id: 'mensal', nome: 'Mensal', preco: clean(process.env.PLANO_MENSAL_PRECO, 40), url: linkOk(process.env.PLANO_MENSAL_URL) },
  { id: 'anual', nome: 'Anual', preco: clean(process.env.PLANO_ANUAL_PRECO, 40), url: linkOk(process.env.PLANO_ANUAL_URL) },
].filter(p => p.url);
const AJUDA_CANCELAR = 'https://help.hotmart.com/pt-br/article/115002183968';
const dataValida = (...xs) => { for (const x of xs) { const n = +x || Date.parse(x || ''); if (n > 1e12) return n; } return 0; }; // a Hotmart manda milissegundos
const periodoDias = plano => /anual|annual|ano|year|12 ?m/i.test(String(plano || '')) ? 366 : 31; // só se a Hotmart não mandar a data da próxima cobrança
const CORTA = new Set(['PURCHASE_CANCELED', 'PURCHASE_REFUNDED', 'PURCHASE_CHARGEBACK', 'PURCHASE_EXPIRED', 'PURCHASE_PROTEST']);
function temAcesso(u) {
  if (!COBRANCA_ATIVA) return true;
  if (!u) return false;
  if (u.cortesia) return true;
  if (GRATIS_ANTES && +u.created < GRATIS_ANTES) return true;
  const c = compras[u.email];
  return !!c && c.status === 'ativo' && (c.ate == null || c.ate > Date.now());
}
const eventosVistos = new Set(load('hotmart-eventos.json', []));
function processarHotmart(ev) { // devolve o que foi feito (texto curto) ou null se ignorado
  const nome = String(ev && ev.event || ''), d = (ev && ev.data) || {};
  const idEv = clean(ev && ev.id, 80);
  if (idEv && eventosVistos.has(idEv)) return 'repetido';
  const produto = String((d.product && d.product.id) ?? '');
  if (HOTMART_PRODUTOS.size && !HOTMART_PRODUTOS.has(produto)) return null;
  const pessoa = d.buyer || d.subscriber || (d.subscription && d.subscription.subscriber) || {};
  const email = clean(pessoa.email, 120).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return null;
  const compra = d.purchase || {}, transacao = clean(compra.transaction, 60), agora = Date.now();
  const sub = d.subscription || {}, plano = clean((sub.plan && sub.plan.name) || (compra.offer && compra.offer.code) || '', 60);
  const assinatura = !!(sub.subscriber || sub.plan) || +compra.recurrence_number > 0;
  const atual = compras[email];
  const proxCobranca = () => dataValida(compra.date_next_charge, sub.date_next_charge, d.date_next_charge);
  let feito = null;
  if (LIBERA.has(nome)) {
    // pagamento único = vitalício (ate: null). Assinatura = até a próxima cobrança + dias de folga.
    // Cada renovação chega como uma compra aprovada nova (recurrence_number 2, 3...), e empurra a data para frente.
    let ate = null, proxima = null;
    if (assinatura) {
      const prox = proxCobranca();
      proxima = prox > agora ? prox : agora + periodoDias(plano || (atual && atual.plano)) * 864e5;
      ate = proxima + FOLGA_DIAS * 864e5;
      if (atual && atual.status === 'ativo' && atual.tipo === 'assinatura' && atual.ate > ate) { ate = atual.ate; proxima = atual.proxima || proxima; } // aviso atrasado de uma renovação antiga não encurta o acesso
    }
    compras[email] = { transacao, produto, status: 'ativo', tipo: assinatura ? 'assinatura' : 'unico', ate, proxima, plano: plano || (atual && atual.plano) || '', assinante: clean(sub.subscriber && sub.subscriber.code, 40) || (atual && atual.assinante) || '', recorrencia: +compra.recurrence_number || 0, evento: nome, atualizado: agora };
    feito = 'liberado';
  } else if (nome === 'PURCHASE_DELAYED') { // cobrança da renovação recusada: o acesso segue até acabar a folga; a Hotmart tenta de novo
    if (!atual || atual.tipo !== 'assinatura') return null;
    compras[email] = { ...atual, atrasado: true, evento: nome, atualizado: agora };
    feito = 'atrasado';
  } else if (nome === 'UPDATE_SUBSCRIPTION_CHARGE_DATE' || nome === 'SWITCH_PLAN') { // mudou o dia da cobrança ou o plano
    if (!atual || atual.tipo !== 'assinatura' || atual.status !== 'ativo') return null;
    const prox = proxCobranca();
    compras[email] = { ...atual, ate: prox > agora ? Math.max(atual.ate || 0, prox + FOLGA_DIAS * 864e5) : atual.ate, proxima: prox > agora ? prox : atual.proxima, plano: plano || atual.plano, evento: nome, atualizado: agora };
    feito = nome === 'SWITCH_PLAN' ? 'plano_trocado' : 'data_trocada';
  } else if (CORTA.has(nome)) {
    if (atual && atual.transacao && transacao && atual.transacao !== transacao) return 'outra_transacao'; // reembolso de uma compra antiga não corta a compra nova
    compras[email] = { ...(atual || {}), transacao: transacao || (atual && atual.transacao) || '', produto, status: 'cortado', ate: agora, evento: nome, atualizado: agora };
    feito = 'cortado';
  } else if (nome === 'SUBSCRIPTION_CANCELLATION') { // assinatura cancelada: usa até o fim do período já pago
    if (!atual || atual.tipo !== 'assinatura') return null; // não mexe em quem comprou o acesso de uma vez
    const fim = proxCobranca() || agora;
    compras[email] = { ...atual, ate: Math.min(atual.ate == null ? fim : atual.ate, fim), proxima: null, cancelada: true, evento: nome, atualizado: agora };
    feito = 'assinatura_cancelada';
  } else return null;
  saveCompras();
  if (idEv) { eventosVistos.add(idEv); if (eventosVistos.size > 5000) eventosVistos.delete(eventosVistos.values().next().value); persist('hotmart-eventos.json', () => [...eventosVistos]); }
  return feito;
}
function planoDe(u) { // o que o app mostra no Perfil sobre a assinatura da própria pessoa
  if (!COBRANCA_ATIVA) return null;
  if (u.cortesia || (GRATIS_ANTES && +u.created < GRATIS_ANTES)) return { tipo: 'cortesia' };
  const c = compras[u.email]; if (!c) return null;
  return { tipo: c.tipo, ativo: c.status === 'ativo' && (c.ate == null || c.ate > Date.now()), ate: c.ate, renova: c.cancelada ? null : (c.proxima || null), cancelada: !!c.cancelada, atrasado: !!c.atrasado, plano: c.plano || '', ajudaCancelar: AJUDA_CANCELAR };
}
const pub = u => ({ id: u.id, email: u.email, name: u.name, country: u.country, kg: u.kg, pid: pidDe(u), foto: !!u.foto, fotoV: u.fotoV || 0, fotoRanking: !!u.fotoRanking, emailOk: !!u.emailOk, acesso: temAcesso(u), plano: planoDe(u), pesoOk: pesoOk(u), ranking: u.ranking, aceite: ultimoAceite(u) && { versao: ultimoAceite(u).versao, em: ultimoAceite(u).em } });
// ---- e-mails (esqueci a senha, confirmação de e-mail, aviso de senha trocada)
// Usa o serviço Resend (resend.com). Configure no Railway (Variables): RESEND_API_KEY e EMAIL_FROM (ex.: "Ronald Jump <nao-responda@seudominio.com.br>").
// Sem essas variáveis, o app funciona normalmente e apenas esconde "Esqueci minha senha".
const EMAIL_TESTE = process.env.EMAIL_TESTE_ARQUIVO || ''; // só para os testes automáticos: grava os e-mails num arquivo em vez de enviar
const EMAIL_ATIVO = !!EMAIL_TESTE || (!!process.env.RESEND_API_KEY && !!process.env.EMAIL_FROM);
// Endereço dos links enviados por e-mail. Nunca usa o endereço que veio na requisição (alguém poderia forjar e roubar o link).
const APP_URL = (process.env.APP_URL || (process.env.RAILWAY_PUBLIC_DOMAIN ? 'https://' + process.env.RAILWAY_PUBLIC_DOMAIN : 'http://localhost:' + PORT)).replace(/\/+$/, '');
const escHtml = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
async function enviarEmail(para, assunto, linhas, botao) {
  if (!EMAIL_ATIVO) return false;
  const texto = linhas.join('\n\n') + (botao ? '\n\n' + botao.url : '') + '\n\nRonald Jump';
  const html = '<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;color:#1c1c1c"><h2 style="color:#d4511a">Ronald Jump</h2>' + linhas.map(l => '<p>' + escHtml(l) + '</p>').join('') +
    (botao ? '<p><a href="' + escHtml(botao.url) + '" style="display:inline-block;background:#e8c231;color:#0a0a0a;padding:14px 22px;border-radius:999px;font-weight:bold;text-decoration:none">' + escHtml(botao.texto) + '</a></p><p style="font-size:12px;color:#777">Se o botão não abrir, copie este endereço: ' + escHtml(botao.url) + '</p>' : '') + '</div>';
  try {
    if (EMAIL_TESTE) { fs.appendFileSync(EMAIL_TESTE, JSON.stringify({ para, assunto, texto }) + '\n'); return true; }
    const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [para], subject: assunto, text: texto, html }) });
    if (!r.ok) { console.error('E-mail não enviado (Resend respondeu ' + r.status + ')'); return false; }
    return true;
  } catch (e) { console.error('E-mail não enviado:', e.message); return false; }
}
// Código de uso único: só o "resumo" (sha256) fica guardado, igual às sessões. Quem lê o arquivo não consegue usar o link.
function novoCodigo(u, campo, minutos) { const c = crypto.randomBytes(32).toString('hex'); u[campo] = { h: sha(c), exp: Date.now() + minutos * 6e4 }; saveUsers(); return c; }
function donoDoCodigo(campo, c) {
  if (!/^[a-f0-9]{64}$/.test(String(c || ''))) return null;
  const h = sha(c); return users.find(u => u[campo] && u[campo].h === h && u[campo].exp > Date.now()) || null;
}
function enviarConfirmacao(u) {
  const c = novoCodigo(u, 'confirma', 7 * 24 * 60);
  return enviarEmail(u.email, 'Confirme seu e-mail no Ronald Jump', ['Olá, ' + u.name + '!', 'Toque no botão abaixo para confirmar que este e-mail é seu. Isso protege sua conta e permite recuperar a senha se você esquecer.'], { texto: 'Confirmar meu e-mail', url: APP_URL + '/entrar.html#confirmar=' + c });
}
function authUser(req) {
  const m = /^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization || '');
  if (!m) return null;
  const s = sessions[sha(m[1])];
  if (!s || s.exp < Date.now()) return null;
  return idxU().byId.get(s.uid) || null;
}
function newSession(uid) {
  const token = crypto.randomBytes(32).toString('hex');
  const mine = Object.entries(sessions).filter(([, v]) => v.uid === uid).sort((a, b) => a[1].exp - b[1].exp);
  while (mine.length >= 5) delete sessions[mine.shift()[0]]; // no máximo 5 aparelhos por conta
  sessions[sha(token)] = { uid, exp: Date.now() + 90 * 864e5 }; saveSessions(); return token;
}
async function checkPw(u, pw) {
  const salt = u ? u.salt : 'x'.repeat(32);
  const h = await scrypt(String(pw ?? '').slice(0, 128), salt);
  return !!u && crypto.timingSafeEqual(h, Buffer.from(u.hash, 'hex'));
}
const okProfile = b => {
  const name = clean(b.name, 20), country = clean(b.country, 2).toUpperCase(), kg = +b.kg;
  if (!name) return 'Informe um nome (até 20 letras).';
  if (!/^[A-Z]{2}$/.test(country)) return 'País inválido.';
  if (b.kg !== null && !(kg >= 30 && kg <= 250)) return 'Peso deve estar entre 30 e 250 kg.';
  return null;
};

// O ranking fica pronto e só é refeito quando algo mudou, no máximo a cada 2 s (e pelo menos a cada 5 min, para a semana "andar"):
// com muita gente abrindo a aba ao mesmo tempo, o servidor não refaz a conta a cada pedido.
const rankCache = {};
function ranking(period) {
  const c = rankCache[period], n = Date.now(), v = verS + ':' + verU;
  if (c && n - c.t < 3e5 && (c.v === v || n - c.t < 2000)) return c.r;
  const r = calcRanking(period); rankCache[period] = { t: n, v, r }; return r;
}
function calcRanking(period) {
  const since = period === 'week' ? Date.now() - 7 * 864e5 : 0;
  const byId = new Map(users.map(u => [u.id, u]));
  const per = new Map(), countries = new Map();
  for (const s of scores) {
    const u = byId.get(s.id);
    if (!u || u.ranking === false || s.ex || s.pub === false || s.ts < since) continue;
    const r = per.get(u.id) || { r: pidDe(u), name: u.name, country: u.country, jumps: 0, secs: 0, ...(u.foto && u.fotoRanking ? { pid: pidDe(u), fv: u.fotoV || 0 } : {}) };
    r.jumps += s.jumps; r.secs += s.secs; per.set(u.id, r);
    countries.set(u.country, (countries.get(u.country) || 0) + s.jumps);
  }
  return {
    users: [...per.values()].sort((a, b) => b.jumps - a.jumps).slice(0, 50),
    countries: [...countries].map(([country, jumps]) => ({ country, jumps })).sort((a, b) => b.jumps - a.jumps).slice(0, 20)
  };
}

function json(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}
function readBody(req, max = 4096) {
  return new Promise((ok, no) => {
    let b = ''; req.on('data', c => { b += c; if (b.length > max) { no(new Error('grande')); req.destroy(); } });
    req.on('end', () => { try { ok(JSON.parse(b || '{}')); } catch (e) { no(e); } });
  });
}

async function api(req, res, url, ip) {
  const p = url.pathname, m = req.method;
  if (p === '/api/ranking' && m === 'GET') return json(res, 200, ranking(url.searchParams.get('period') === 'all' ? 'all' : 'week'));

  if (p.startsWith('/api/foto/') && m === 'GET') { // foto só aparece para outras pessoas se o dono ativou "mostrar no ranking"
    const dono = idxU().byPid.get(p.slice(10));
    if (!dono || !dono.foto || !dono.fotoRanking || dono.ranking === false) return json(res, 404, { erro: 'Não encontrado' });
    return fs.readFile(arqFoto(dono), (e, buf) => {
      if (e) return json(res, 404, { erro: 'Não encontrado' });
      res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Content-Length': buf.length, 'Cache-Control': 'public, max-age=3600' }); res.end(buf);
    });
  }

  if (p === '/api/hotmart/webhook' && m === 'POST') { // a Hotmart avisa aqui cada compra, reembolso, cancelamento
    if (HOTMART_HOTTOK.length < 8) return json(res, 404, { erro: 'Não encontrado' });
    if (limited('hotmart:' + ip, 600, 36e5)) return json(res, 429, { erro: 'Muitos avisos.' });
    const a = Buffer.from(String(req.headers['x-hotmart-hottok'] || '')), b2 = Buffer.from(HOTMART_HOTTOK);
    if (a.length !== b2.length || !crypto.timingSafeEqual(a, b2)) { log('hotmart_recusado', ip); return json(res, 401, { erro: 'Não autorizado.' }); }
    let ev; try { ev = await readBody(req, 64000); } catch { return json(res, 400, { erro: 'Corpo inválido.' }); }
    const feito = processarHotmart(ev);
    log('hotmart', ip, String(ev && ev.event || '') + ':' + (feito || 'ignorado'));
    return json(res, 200, { ok: true });
  }

  if ((p === '/api/kids/aceite' || p === '/api/kids/retirar') && m === 'POST') {
    const origem = req.headers.origin || '';
    if (!KIDS_ORIGENS.has(origem)) return json(res, 403, { erro: 'Origem não permitida.' });
    if (!DURAVEL) return json(res, 503, { erro: 'Tente de novo mais tarde.' });
    if (limited('kids:' + ip, 30, 36e5)) return json(res, 429, { erro: 'Muitas tentativas. Tente mais tarde.' });
    const b = await readBody(req, 2000), codigo = String(b.codigo || ''), agora = Date.now();
    if (!KIDS_CODIGO.test(codigo)) return json(res, 400, { erro: 'Código inválido.' });
    const atual = kids.find(k => k.codigo === codigo);
    if (p === '/api/kids/retirar') {
      if (!atual) return json(res, 404, { erro: 'Código não encontrado.' });
      if (!atual.retirado) { atual.retirado = agora; saveKids(); }
      return json(res, 200, { ok: true });
    }
    if (atual) return json(res, 200, { ok: true }); // reenvio do mesmo registro
    let texto; try { texto = await termoKids(origem, String(b.versao || '')); } catch { return json(res, 503, { erro: 'Tente de novo mais tarde.' }); }
    if (!texto) return json(res, 409, { erro: 'O termo foi atualizado. Abra o Kids de novo para ler a versão nova.' });
    const em = Date.parse(b.em); // hora do celular, se fizer sentido: o envio pode acontecer dias depois
    if (!kids.some(k => k.codigo === codigo)) { kids.push({ codigo, versao: String(b.versao), texto, em: em <= agora && em > agora - 30 * 864e5 ? em : agora, recebido: agora }); saveKids(); }
    return json(res, 200, { ok: true });
  }

  if (p === '/api/register' && m === 'POST') {
    if (!DURAVEL) return json(res, 503, { erro: 'Cadastros temporariamente pausados: o servidor está sendo configurado para guardar as contas com segurança. Tente de novo mais tarde.' });
    if (limited('reg:' + ip, 40, 36e5)) return json(res, 429, { erro: 'Muitas tentativas. Tente mais tarde.' });
    const b = await readBody(req);
    const email = clean(b.email, 120).toLowerCase(), pw = String(b.password ?? '');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return json(res, 400, { erro: 'E-mail inválido.' });
    const fraca = senhaFraca(pw, email); if (fraca) return json(res, 400, { erro: fraca });
    // app novo manda b.aceite; app antigo ainda em cache manda só b.consent e recebe a tela de aceite quando atualizar
    const ac = b.aceite || null;
    if (ac) { const e = erroAceite(ac); if (e) return json(res, 400, { erro: e }); if (!ac.peso) b.kg = null; else if (b.kg == null) return json(res, 400, { erro: 'Peso deve estar entre 30 e 250 kg.' }); }
    else if (b.consent !== true) return json(res, 400, { erro: 'É preciso aceitar o contrato para criar a conta.' });
    else if (b.kg == null) return json(res, 400, { erro: 'Peso deve estar entre 30 e 250 kg.' });
    const bad = okProfile(b); if (bad) return json(res, 400, { erro: bad });
    if (idxU().byEmail.has(email)) return json(res, 409, { erro: 'Este e-mail já está cadastrado. Entre com sua senha.' });
    const salt = crypto.randomBytes(16).toString('hex'), hash = (await scrypt(pw, salt)).toString('hex');
    const u = { id: crypto.randomUUID(), email, name: clean(b.name, 20), country: clean(b.country, 2).toUpperCase(), kg: b.kg === null ? null : +b.kg, salt, hash, created: Date.now() };
    if (ac) registrarAceite(u, { ...CONTRATO, peso: ac.peso, ranking: ac.ranking }, 'cadastro');
    users.push(u); saveUsers(); log('register', ip); enviarConfirmacao(u);
    return json(res, 200, { token: newSession(u.id), user: pub(u) });
  }

  if (p === '/api/login' && m === 'POST') {
    const b = await readBody(req), email = clean(b.email, 120).toLowerCase();
    if (limited('login:' + ip, 60, 9e5) || limited('loginE:' + email, 5, 9e5)) return json(res, 429, { erro: 'Muitas tentativas. Aguarde alguns minutos.' });
    const u = idxU().byEmail.get(email);
    if (!(await checkPw(u, b.password))) { log('login_fail', ip, sha(email).slice(0, 8)); return json(res, 401, { erro: 'E-mail ou senha incorretos.' }); }
    return json(res, 200, { token: newSession(u.id), user: pub(u) });
  }

  if (p === '/api/senha/esqueci' && m === 'POST') { // sempre responde igual, exista ou não a conta (não revela quem é cliente)
    const b = await readBody(req), email = clean(b.email, 120).toLowerCase();
    if (!EMAIL_ATIVO) return json(res, 503, { erro: 'A recuperação de senha ainda não está ativada. Fale com o suporte do Ronald Jump.' });
    if (limited('esq:' + ip, 10, 36e5) || limited('esqE:' + email, 3, 36e5)) return json(res, 429, { erro: 'Muitos pedidos. Tente de novo em uma hora.' });
    const u = idxU().byEmail.get(email);
    if (u) {
      const c = novoCodigo(u, 'reset', 30);
      enviarEmail(u.email, 'Criar uma nova senha no Ronald Jump', ['Recebemos um pedido para criar uma nova senha para sua conta.', 'O link vale por 30 minutos e só funciona uma vez. Se não foi você, ignore este e-mail: sua senha continua a mesma.'], { texto: 'Criar nova senha', url: APP_URL + '/entrar.html#redefinir=' + c });
      log('senha_esqueci', ip);
    }
    return json(res, 200, { ok: true });
  }
  if (p === '/api/senha/redefinir' && m === 'POST') {
    if (limited('redef:' + ip, 10, 36e5)) return json(res, 429, { erro: 'Muitas tentativas. Tente mais tarde.' });
    const b = await readBody(req), u = donoDoCodigo('reset', b.codigo), nova = String(b.novaSenha ?? '');
    if (!u) return json(res, 400, { erro: 'Este link expirou ou já foi usado. Peça um novo em "Esqueci minha senha".' });
    const fraca = senhaFraca(nova, u.email); if (fraca) return json(res, 400, { erro: fraca });
    u.salt = crypto.randomBytes(16).toString('hex'); u.hash = (await scrypt(nova, u.salt)).toString('hex');
    delete u.reset; u.emailOk = true; // quem recebeu o link no e-mail provou que o e-mail é dele
    for (const k in sessions) if (sessions[k].uid === u.id) delete sessions[k]; // derruba todos os aparelhos
    saveUsers(); log('senha_redefinida', ip);
    enviarEmail(u.email, 'Sua senha do Ronald Jump foi trocada', ['A senha da sua conta acabou de ser trocada. Se foi você, está tudo certo.', 'Se não foi você, use "Esqueci minha senha" agora para criar outra.']);
    return json(res, 200, { token: newSession(u.id), user: pub(u) });
  }
  if (p === '/api/email/confirmar' && m === 'POST') {
    if (limited('conf:' + ip, 20, 36e5)) return json(res, 429, { erro: 'Muitas tentativas. Tente mais tarde.' });
    const b = await readBody(req), u = donoDoCodigo('confirma', b.codigo);
    if (!u) return json(res, 400, { erro: 'Este link expirou ou já foi usado. No app, vá em Perfil e peça um novo.' });
    u.emailOk = true; delete u.confirma; saveUsers(); log('email_confirmado', ip);
    return json(res, 200, { ok: true });
  }

  if (p.startsWith('/api/admin/')) { // só com o ADMIN_TOKEN configurado no Railway (Variables)
    const tk = process.env.ADMIN_TOKEN || '', recebido = (req.headers.authorization || '').replace(/^Bearer /, '');
    if (tk.length < 24) return json(res, 404, { erro: 'Não encontrado' });
    if ((hits.get('admin:' + ip) || []).filter(x => Date.now() - x < 9e5).length >= 10) return json(res, 429, { erro: 'Muitas tentativas. Aguarde 15 minutos.' }); // só conta senha errada
    const a = Buffer.from(recebido), b2 = Buffer.from(tk);
    if (a.length !== b2.length || !crypto.timingSafeEqual(a, b2)) { limited('admin:' + ip, 10, 9e5); log('admin_recusado', ip); return json(res, 401, { erro: 'Não autorizado.' }); }
    if (p === '/api/admin/acesso' && m === 'POST') { // dar ou tirar acesso de cortesia: {"email": "...", "liberar": true}
      const b = await readBody(req), alvo = idxU().byEmail.get(clean(b.email, 120).toLowerCase());
      if (!alvo) return json(res, 404, { erro: 'Conta não encontrada.' });
      alvo.cortesia = b.liberar === true; saveUsers(); log('admin_acesso', ip, b.liberar === true ? 'liberou' : 'tirou');
      return json(res, 200, { ok: true, email: alvo.email, acesso: temAcesso(alvo), cortesia: !!alvo.cortesia, compra: compras[alvo.email] || null });
    }
    if (p === '/api/admin/aceites' && m === 'GET') { // painel /aceites: quem aceitou, quando, qual versão e quais escolhas
      log('admin_aceites', ip);
      return json(res, 200, { versao: CONTRATO.versao, contas: users.map(x => ({ id: x.id, nome: x.name, email: x.email, criada: x.created, aceites: x.aceites || [] })), kids, textos: listarTextos().map(d => ({ versao: d.versao, codigo: d.codigo, desde: d.desde })) });
    }
    if (p === '/api/admin/comprovante' && m === 'GET') {
      const alvo = idxU().byId.get(url.searchParams.get('id') || ''), doc = alvo && ultimoAceite(alvo) && comprovante(alvo);
      if (!doc) return json(res, 404, { erro: 'Comprovante não encontrado.' });
      log('admin_comprovante', ip); res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); return res.end(doc);
    }
    if (p === '/api/admin/texto' && m === 'GET') {
      const d = lerTexto(url.searchParams.get('codigo') || ''); if (!d) return json(res, 404, { erro: 'Texto não encontrado.' });
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end(d.contrato.replace('</main>', () => '<hr>' + ((/<main>([\s\S]*)<\/main>/.exec(d.privacidade) || [])[1] || '') + '</main>'));
    }
    if (p === '/api/admin/estado' && m === 'GET') return json(res, 200, { cobrancaAtiva: COBRANCA_ATIVA, compras: Object.values(compras).filter(c => c.status === 'ativo').length, contas: users.length, treinos: scores.length, fotos: users.filter(x => x.foto).length, disco: espacoDisco(), dados: ONDE, duravel: DURAVEL, pasta: DATA_DIR, versao: VERSAO_APP });
    if (p === '/api/admin/backup' && m === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Disposition': 'attachment; filename="backup-ronald-jump-' + new Date().toISOString().slice(0, 10) + '.json"', 'Cache-Control': 'no-store' });
      const comFoto = users.filter(x => x.foto).map(x => x.id), us = users.slice(), sc = scores.slice(); // cópia do momento: o resto do servidor continua funcionando enquanto envia
      const escrever = t => new Promise(ok => { if (res.write(t)) ok(); else res.once('drain', ok); });
      await escrever('{"tipo":"ronald-jump-backup","versao":' + VERSAO_APP + ',"geradoEm":' + JSON.stringify(new Date().toISOString()) + ',"users":' + JSON.stringify(us) + ',"scores":' + JSON.stringify(sc) + ',"compras":' + JSON.stringify(compras) + ',"kids":' + JSON.stringify(kids) + ',"contratos":' + JSON.stringify(listarTextos()) + ',"fotos":{');
      let primeira = true;
      for (const id of comFoto) {
        let buf; try { buf = await fs.promises.readFile(path.join(FOTOS, id + '.jpg')); } catch { continue; }
        await escrever((primeira ? '' : ',') + JSON.stringify(id) + ':"data:image/jpeg;base64,' + buf.toString('base64') + '"'); primeira = false;
      }
      return res.end('}}');
    }
    if (p === '/api/admin/restaurar' && m === 'POST') { // junta o backup com o que já existe (não apaga contas novas)
      const b = await readBody(req, 40e6);
      if (b.tipo !== 'ronald-jump-backup' || !Array.isArray(b.users) || !Array.isArray(b.scores)) return json(res, 400, { erro: 'Arquivo de backup inválido.' });
      let novas = 0, treinos = 0, fotosOk = 0;
      for (const x of b.users) {
        if (!x || typeof x.id !== 'string' || typeof x.email !== 'string' || typeof x.hash !== 'string' || typeof x.salt !== 'string') continue;
        if (users.some(y => y.id === x.id || y.email === x.email)) continue;
        users.push({ id: x.id, email: clean(x.email, 120).toLowerCase(), name: clean(x.name, 20), country: clean(x.country, 2).toUpperCase(), kg: x.kg === null ? null : +x.kg || 70, ...(Array.isArray(x.aceites) ? { aceites: x.aceites } : {}), ...(typeof x.ranking === 'boolean' ? { ranking: x.ranking } : {}), salt: x.salt, hash: x.hash, created: +x.created || Date.now(), emailOk: !!x.emailOk, foto: false, fotoV: 0, fotoRanking: !!x.fotoRanking }); novas++;
      }
      for (const x of b.scores) {
        if (x && EXERCICIOS.has(x.ex)) {
          if (!users.some(y => y.id === x.id) || !(+x.reps >= 1) || !(+x.secs >= 3) || scores.some(y => y.id === x.id && y.ts === +x.ts && y.ex === x.ex)) continue;
          scores.push({ id: x.id, jumps: 0, ex: x.ex, reps: Math.floor(+x.reps), ...cargaOk(x.carga), secs: Math.floor(+x.secs), ts: Math.floor(+x.ts), pub: false }); treinos++; continue;
        }
        if (!x || !users.some(y => y.id === x.id) || !(+x.jumps >= 1) || !(+x.secs >= 5)) continue;
        if (scores.some(y => y.id === x.id && y.ts === +x.ts && y.jumps === +x.jumps)) continue;
        scores.push({ id: x.id, jumps: Math.floor(+x.jumps), secs: Math.floor(+x.secs), ts: Math.floor(+x.ts), pub: x.pub !== false }); treinos++;
      }
      for (const d of Array.isArray(b.contratos) ? b.contratos : []) { // só entra se o código bater com o texto
        if (d && typeof d.contrato === 'string' && typeof d.privacidade === 'string' && crypto.createHash('sha256').update(d.contrato + d.privacidade).digest('hex').slice(0, 16) === d.codigo) arquivarTexto({ versao: String(d.versao), codigo: d.codigo, desde: +d.desde || 0, contrato: d.contrato, privacidade: d.privacidade });
      }
      for (const k of Array.isArray(b.kids) ? b.kids : []) {
        if (!k || !KIDS_CODIGO.test(k.codigo) || !(+k.em > 0) || !/^[a-f0-9]{16}$/.test(k.texto)) continue;
        const ja = kids.find(y => y.codigo === k.codigo);
        if (ja) { if (+k.retirado && !ja.retirado) ja.retirado = +k.retirado; continue; }
        kids.push({ codigo: k.codigo, versao: clean(k.versao, 20), texto: k.texto, em: +k.em, recebido: +k.recebido || +k.em, ...(+k.retirado ? { retirado: +k.retirado } : {}) });
      }
      saveKids();
      for (const [id, d] of Object.entries(b.fotos || {})) {
        const u2 = users.find(y => y.id === id), mm = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String(d));
        if (!u2 || u2.foto || !mm) continue; const buf = Buffer.from(mm[1], 'base64');
        if (buf.length > 100000 || !(buf[0] === 0xff && buf[1] === 0xd8)) continue;
        fs.writeFileSync(arqFoto(u2), buf, { mode: 0o600 }); u2.foto = true; u2.fotoV = Date.now(); fotosOk++;
      }
      if (b.compras && typeof b.compras === 'object') { for (const [em, c] of Object.entries(b.compras)) if (!compras[em] && c && typeof c === 'object') compras[em] = c; saveCompras(); }
      saveUsers(); saveScores(); log('admin_restaurar', ip, novas + ' contas');
      return json(res, 200, { ok: true, contasRestauradas: novas, treinosRestaurados: treinos, fotosRestauradas: fotosOk });
    }
    return json(res, 404, { erro: 'Não encontrado' });
  }

  const u = authUser(req);
  if (!u) return json(res, 401, { erro: 'Faça login para continuar.' });

  if (p === '/api/logout' && m === 'POST') {
    const t = (req.headers.authorization || '').slice(7); delete sessions[sha(t)]; saveSessions(); return json(res, 200, { ok: true });
  }
  if (p === '/api/me' && m === 'GET') {
    const todos = treinosDe(u.id).slice().sort((a, b) => b.ts - a.ts);
    const workouts = todos.filter(s => !s.ex).slice(0, 300).map(s => ({ t: s.ts, jumps: s.jumps, secs: s.secs }));
    const exercicios = todos.filter(s => s.ex).slice(0, 300).map(s => ({ t: s.ts, ex: s.ex, reps: s.reps, carga: s.carga, secs: s.secs }));
    return json(res, 200, { user: pub(u), workouts, exercicios, moedas: todos.reduce((s, x) => s + (x.ex ? 0 : moedasDe(x.jumps)), 0), emailAtivo: EMAIL_ATIVO, cobrancaAtiva: COBRANCA_ATIVA, comprarUrl: COMPRAR_URL || (PLANOS[0] && PLANOS[0].url) || '', planos: PLANOS, contrato: CONTRATO.versao });
  }
  if (p === '/api/aceite' && m === 'POST') { // tela de aceite do app
    const b = await readBody(req), e = erroAceite(b); if (e) return json(res, 400, { erro: e });
    if (limited('aceite:' + u.id, 30, 36e5)) return json(res, 429, { erro: 'Muitas tentativas.' });
    if (b.peso && +b.kg >= 30 && +b.kg <= 250) u.kg = +b.kg;
    registrarAceite(u, { ...CONTRATO, peso: b.peso, ranking: b.ranking }, 'app'); saveUsers(); log('aceite', ip, CONTRATO.versao);
    return json(res, 200, { user: pub(u) });
  }
  if (p === '/api/contrato' && m === 'GET') { // o contrato que a pessoa aceitou, com o comprovante
    const a = ultimoAceite(u), doc = a && a.versao === CONTRATO.versao && comprovante(u); if (!doc) return json(res, 409, { erro: 'Aceite a versão atual do contrato para baixar o comprovante.' });
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Disposition': 'attachment; filename="meu-contrato-ronald-jump.html"', 'Cache-Control': 'no-store' });
    return res.end(doc);
  }
  if (p === '/api/me' && m === 'PATCH') {
    const b = await readBody(req), merged = { name: b.name ?? u.name, country: b.country ?? u.country, kg: b.kg ?? u.kg };
    const a = ultimoAceite(u), mudaPeso = !!a && typeof b.peso === 'boolean' && b.peso !== a.peso, mudaRank = typeof b.ranking === 'boolean' && b.ranking !== u.ranking;
    if ((mudaPeso || mudaRank) && limited('pref:' + u.id, 30, 36e5)) return json(res, 429, { erro: 'Muitas tentativas.' });
    const autoriza = mudaPeso ? b.peso : pesoOk(u);
    if (!autoriza) merged.kg = null; // sem autorização o peso não é guardado, mesmo que um app antigo mande
    else if (merged.kg == null) return json(res, 400, { erro: 'Peso deve estar entre 30 e 250 kg.' });
    const bad = okProfile(merged); if (bad) return json(res, 400, { erro: bad });
    u.name = clean(merged.name, 20); u.country = clean(merged.country, 2).toUpperCase(); u.kg = merged.kg === null ? null : +merged.kg;
    if (mudaRank) u.ranking = b.ranking;
    if (a && (mudaPeso || mudaRank)) registrarAceite(u, { versao: a.versao, codigo: a.codigo, peso: autoriza, ranking: u.ranking }, 'perfil');
    if (typeof b.fotoRanking === 'boolean') u.fotoRanking = b.fotoRanking && !!u.foto;
    saveUsers();
    return json(res, 200, { user: pub(u) });
  }
  if (p === '/api/account' && m === 'DELETE') {
    const b = await readBody(req);
    if (limited('del:' + u.id, 5, 36e5)) return json(res, 429, { erro: 'Muitas tentativas.' });
    if (!(await checkPw(u, b.password))) return json(res, 401, { erro: 'Senha incorreta.' });
    try { fs.unlinkSync(arqFoto(u)); } catch {}
    users = users.filter(x => x.id !== u.id); scores = scores.filter(s => s.id !== u.id);
    for (const k in sessions) if (sessions[k].uid === u.id) delete sessions[k];
    saveUsers(); saveScores(); saveSessions(); log('delete_account', ip);
    return json(res, 200, { ok: true });
  }
  if (p === '/api/foto' && m === 'GET') { // a própria foto (precisa do token, por isso o app a baixa por aqui)
    return fs.readFile(u.foto ? arqFoto(u) : '/nada', (e, buf) => {
      if (e) return json(res, 404, { erro: 'Sem foto' });
      res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Content-Length': buf.length, 'Cache-Control': 'no-store' }); res.end(buf);
    });
  }
  if (p === '/api/foto' && m === 'PUT') {
    if (limited('foto:' + u.id, 10, 36e5)) return json(res, 429, { erro: 'Muitas trocas de foto. Tente mais tarde.' });
    const b = await readBody(req, 140000), m2 = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String(b.foto || ''));
    if (!m2) return json(res, 400, { erro: 'Envie uma imagem JPEG.' });
    const buf = Buffer.from(m2[1], 'base64');
    if (buf.length < 200 || buf.length > 100000) return json(res, 400, { erro: 'A foto deve ter no máximo 100 KB.' });
    if (!(buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff)) return json(res, 400, { erro: 'Arquivo de imagem inválido.' });
    fs.writeFileSync(arqFoto(u), buf, { mode: 0o600 }); u.foto = true; u.fotoV = Date.now(); saveUsers(); log('foto_atualizada', ip);
    return json(res, 200, { user: pub(u) });
  }
  if (p === '/api/foto' && m === 'DELETE') {
    try { fs.unlinkSync(arqFoto(u)); } catch {}
    u.foto = false; u.fotoV = 0; u.fotoRanking = false; saveUsers();
    return json(res, 200, { user: pub(u) });
  }
  if (p === '/api/email/reenviar' && m === 'POST') {
    if (u.emailOk) return json(res, 200, { ok: true, jaConfirmado: true });
    if (!EMAIL_ATIVO) return json(res, 503, { erro: 'O envio de e-mails ainda não está ativado.' });
    if (limited('reenv:' + u.id, 3, 36e5)) return json(res, 429, { erro: 'Já enviamos há pouco. Confira sua caixa de entrada e o spam.' });
    await enviarConfirmacao(u); return json(res, 200, { ok: true });
  }
  if (p === '/api/logout-all' && m === 'POST') {
    for (const k in sessions) if (sessions[k].uid === u.id) delete sessions[k];
    saveSessions(); log('logout_all', ip); return json(res, 200, { ok: true });
  }
  if (p === '/api/password' && m === 'POST') {
    if (limited('pw:' + u.id, 5, 36e5)) return json(res, 429, { erro: 'Muitas tentativas.' });
    const b = await readBody(req), nova = String(b.novaSenha ?? '');
    if (!(await checkPw(u, b.senhaAtual))) return json(res, 401, { erro: 'Senha atual incorreta.' });
    const fraca = senhaFraca(nova, u.email); if (fraca) return json(res, 400, { erro: fraca });
    u.salt = crypto.randomBytes(16).toString('hex'); u.hash = (await scrypt(nova, u.salt)).toString('hex'); saveUsers();
    const atual = sha((req.headers.authorization || '').slice(7));
    for (const k in sessions) if (sessions[k].uid === u.id && k !== atual) delete sessions[k]; // derruba os outros aparelhos
    saveSessions(); log('password_change', ip);
    enviarEmail(u.email, 'Sua senha do Ronald Jump foi trocada', ['A senha da sua conta acabou de ser trocada. Se foi você, está tudo certo.', 'Se não foi você, use "Esqueci minha senha" agora para criar outra.']);
    return json(res, 200, { ok: true });
  }
  if (p === '/api/export' && m === 'GET') {
    const workouts = treinosDe(u.id).slice().sort((a, b) => b.ts - a.ts).map(s => ({ data: new Date(s.ts).toISOString(), ...(s.ex ? { exercicio: s.ex, repeticoes: s.reps, cargaKg: s.carga } : { saltos: s.jumps }), segundos: s.secs, noRanking: !s.ex && s.pub !== false }));
    let foto = null; try { if (u.foto) foto = 'data:image/jpeg;base64,' + fs.readFileSync(arqFoto(u)).toString('base64'); } catch {}
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Disposition': 'attachment; filename="meus-dados-ronald-jump.json"', 'Cache-Control': 'no-store' });
    return res.end(JSON.stringify({ geradoEm: new Date().toISOString(), conta: { email: u.email, nome: u.name, pais: u.country, pesoKg: u.kg, criadaEm: new Date(u.created).toISOString(), emailConfirmado: !!u.emailOk, fotoVisivelNoRanking: !!u.fotoRanking }, aceites: (u.aceites || []).map(x => ({ data: new Date(x.em).toISOString(), versao: x.versao, codigoDoTexto: x.codigo, maiorDe18: x.maior18, aceitouContrato: x.contrato, autorizaPeso: x.peso, autorizaRanking: x.ranking, onde: x.via })), compra: compras[u.email] ? { situacao: compras[u.email].status, tipo: compras[u.email].tipo, transacao: compras[u.email].transacao } : null, foto, treinos: workouts }, null, 2));
  }
  if (p === '/api/score' && m === 'POST') {
    if (!temAcesso(u)) return json(res, 402, { erro: 'Seu acesso não está ativo. Assine o Ronald Jump para salvar treinos e entrar no ranking.', semAcesso: true });
    if (limited('score:' + u.id, 60, 36e5)) return json(res, 429, { erro: 'Muitos envios. Tente mais tarde.' });
    const b = await readBody(req), jumps = Math.floor(+b.jumps), secs = Math.floor(+b.secs), now = Date.now();
    if (b.ex !== undefined) {
      const reps = Math.floor(+b.reps);
      if (!EXERCICIOS.has(b.ex) || !(secs >= 3 && secs <= 3600) || !(reps >= 1 && reps <= 2000) || reps > secs * 3) return json(res, 400, { erro: 'Resultado fora do limite.' });
      const t = Number.isFinite(+b.t) && +b.t > now - 7 * 864e5 && +b.t < now + 3e5 ? Math.floor(+b.t) : now;
      if (!treinosDe(u.id).some(s => s.ts === t && s.ex === b.ex)) addScore({ id: u.id, jumps: 0, ex: b.ex, reps, ...cargaOk(b.carga), secs, ts: t, pub: false });
      return json(res, 200, { ok: true, ts: t, posicao: null });
    }
    if (!(secs >= 5 && secs <= 3600) || !(jumps >= 1 && jumps <= 5000) || jumps > secs * 5) return json(res, 400, { erro: 'Resultado fora do limite.' });
    const t = Number.isFinite(+b.t) && +b.t > now - 7 * 864e5 && +b.t < now + 3e5 ? Math.floor(+b.t) : now;
    const meus = treinosDe(u.id);
    if (meus.some(s => s.ts === t && s.jumps === jumps)) return json(res, 200, { ok: true, ts: t, posicao: null });
    const day = meus.filter(s => s.ts > now - 864e5).reduce((a, s) => a + s.jumps, 0);
    if (day + jumps > 60000) return json(res, 400, { erro: 'Limite diário atingido.' });
    addScore({ id: u.id, jumps, secs, ts: t, pub: b.pub !== false && u.ranking !== false });
    // posição na semana: soma os saltos da própria pessoa agora e compara com o ranking pronto (sem refazer a conta de todo mundo)
    let pos = 0;
    if (b.pub !== false && u.ranking !== false) {
      const desde = now - 7 * 864e5, minha = treinosDe(u.id).reduce((a, s) => a + (s.pub !== false && s.ts >= desde ? s.jumps : 0), 0), eu = pidDe(u);
      const outros = ranking('week').users.filter(x => x.r !== eu);
      const acima = outros.filter(x => x.jumps > minha).length;
      pos = acima < 50 ? acima + 1 : 0;
    }
    return json(res, 200, { ok: true, ts: t, posicao: pos || null });
  }
  return json(res, 404, { erro: 'Não encontrado' });
}

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.task': 'application/octet-stream' };

const srv = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const proto = String(req.headers['x-forwarded-proto'] || '').split(',').pop().trim();
  if (proto === 'http' && !/^(localhost|127\.)/.test(req.headers.host || '')) { res.writeHead(301, { Location: 'https://' + req.headers.host + req.url }); return res.end(); }
  seguranca(res, proto === 'https');
  const ip = String(req.headers['x-real-ip'] || String(req.headers['x-forwarded-for'] || '').split(',').pop() || req.socket.remoteAddress || '').trim(); // IP do cliente informado pelo proxy
  if (url.pathname.startsWith('/api/')) {
    // Token no cabeçalho (sem cookies). Só origens conhecidas podem chamar a API de outro domínio (o app das lojas).
    const o = req.headers.origin;
    if (o && (ORIGENS.has(o) || (url.pathname.startsWith('/api/kids/') && KIDS_ORIGENS.has(o)))) { res.setHeader('Access-Control-Allow-Origin', o); res.setHeader('Vary', 'Origin'); }
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
    if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
    if (url.pathname === '/api/health') return json(res, 200, { ok: true, versao: infoBuild().versao || VERSAO_APP, build: infoBuild().id, versaoServidor: VERSAO_APP, arquivosDesatualizados: !!infoBuild().versao && infoBuild().versao !== VERSAO_APP, novidades: NOVIDADES, email: EMAIL_ATIVO, cobranca: COBRANCA_ATIVA, comprarUrl: COMPRAR_URL || (PLANOS[0] && PLANOS[0].url) || '', planos: PLANOS, contrato: CONTRATO.versao, hora: new Date().toISOString(), dados: ONDE, duravel: DURAVEL, volumeEncontrado: !!VOLUME, discoCriadoEm, disco: espacoDisco(), noArDesde: NO_AR_DESDE, release: RELEASE });
    if (limited('api:' + ip, 600, 6e4)) return json(res, 429, { erro: 'Muitas requisições. Aguarde um instante.' });
    try { return await api(req, res, url, ip); }
    catch (e) { return json(res, e && e.message === 'grande' ? 413 : 400, { erro: 'Requisição inválida.' }); }
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { erro: 'Método não permitido' });
  let p = decodeURIComponent(url.pathname);
  if (p === '/entrar') p = '/entrar.html';
  if (p === '/conheca' || p === '/comprar') p = '/conheca.html';
  if (p === '/bem-vindo') p = '/bem-vindo.html';
  if (p === '/excluir-conta') p = '/excluir-conta.html';
  if (p === '/privacidade') p = '/privacidade.html';
  if (p === '/contrato' || p === '/termos') p = '/contrato.html';
  if (p === '/status') p = '/status.html';
  if (p === '/aceites') p = '/aceites.html';
  if (p === '/estavel') p = '/estavel/';
  if (p.endsWith('/')) p += 'index.html';
  const file = path.normalize(path.join(PUB, p));
  if (!file.startsWith(PUB)) return json(res, 403, { erro: 'Proibido' });
  const base = path.basename(p);
  const PRIVADOS = new Set(['server.js', 'package.json', 'package-lock.json', 'readme.md', 'scores.json', 'users.json', 'sessions.json', 'compras.json', 'hotmart-eventos.json', 'cobranca-inicio.json', 'kids-aceites.json']);
  const candidates = [file];
  if (FLAT && !base.startsWith('.') && !PRIVADOS.has(base.toLowerCase())) { // modo plano: arquivos soltos na raiz; a versão estável usa o prefixo estavel-
    if (p.startsWith('/estavel/')) candidates.push(path.join(ROOT, 'estavel-' + p.slice(9)));
    candidates.push(path.join(ROOT, base));
  }
  const send = (f, st) => {
    const ext = path.extname(f), tipo = MIME[ext] || 'application/octet-stream';
    if (/^index\.html$|^entrar\.html$/.test(path.basename(f)) && req.method !== 'HEAD') { // páginas: apontam para os arquivos da versão atual (?v=<build>) e nunca ficam em cache
      return fs.readFile(f, 'utf8', (e, html) => {
        if (e) return json(res, 404, { erro: 'Não encontrado' });
        const corpo = Buffer.from(html.replace(/\?v=__V__/g, '?v=' + infoBuild().id), 'utf8');
        res.writeHead(200, { 'Content-Type': tipo, 'Content-Length': corpo.length, 'Cache-Control': 'no-store' }); res.end(corpo);
      });
    }
    const longo = /^\/(vendor|icons|model)\//.test(p);                                  // bibliotecas, ícones e modelo: cache longo
    const versionado = /\.(js|css|mjs)$/.test(f) && /^[a-f0-9]{6,}$/.test(url.searchParams.get('v') || ''); // ?v=<build>: a URL muda quando o arquivo muda
    const cc = (longo || versionado) ? (versionado ? 'public, max-age=31536000, immutable' : 'public, max-age=604800') : (/\.html$/.test(f) ? 'no-store' : 'no-cache');
    res.writeHead(200, { 'Content-Type': tipo, 'Content-Length': st.size, 'Cache-Control': cc });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(f).pipe(res);
  };
  const tryNext = i => {
    if (i >= candidates.length) return json(res, 404, { erro: 'Não encontrado' });
    fs.stat(candidates[i], (err, st) => (err || !st.isFile()) ? tryNext(i + 1) : send(candidates[i], st));
  };
  tryNext(0);
});
srv.requestTimeout = 30000; srv.headersTimeout = 15000; srv.keepAliveTimeout = 5000;
srv.listen(PORT, () => console.log('Ronald Jump rodando na porta ' + PORT));
