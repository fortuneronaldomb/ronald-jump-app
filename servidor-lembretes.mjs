// Lembretes para pular (notificações Web Push). Sem dependências externas: a criptografia segue as RFC 8291, 8188 e 8292.
// Cada pessoa liga no Perfil, escolhe o horário e os dias. Quem já treinou no dia não recebe aviso.
// Dados em DATA_DIR: lembretes.json (horários e aparelhos) e vapid.json (chave do servidor: se for apagada, todos precisam ligar de novo).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const b64 = b => Buffer.from(b).toString('base64url');
const JANELA = 60; // minutos: se o servidor estava fora do ar na hora marcada, ainda avisa até 1 h depois; passou disso, deixa para o dia seguinte
const TTL = 3 * 3600; // celular desligado: o aviso espera até 3 h e depois some
const MAX_APARELHOS = 5;
// Só envia para os serviços de aviso dos navegadores. Sem isso, alguém poderia fazer o servidor chamar qualquer endereço.
const SERVICOS = /^(fcm\.googleapis\.com|jmt17\.google\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)+push\.apple\.com|([a-z0-9-]+\.)+notify\.windows\.com)$/;

// ---- textos
const TEXTOS = {
  pt: {
    dia: [
      ['Hora de pular!', 'Bora fazer o Ronald Jump de hoje?'],
      ['Já deu um pulinho hoje?', 'Dá uns 50 pulinhos aí, é rapidinho.'],
      ['Partiu pular?', 'Um pouco todo dia já faz diferença.'],
      ['Uma pausa para pular', 'Levanta, pega o celular e dá uns pulos.'],
      ['Sua corda está esperando', 'Abra o app e pule um pouquinho agora.']],
    seguidos: n => [n + ' dias seguidos!', 'Pule hoje e chegue a ' + (n + 1) + '.'],
    volta: ['Que tal pular hoje?', 'Comece leve: uns 50 pulinhos já valem.'],
    noite: ['Ainda dá tempo de pular hoje', 'Uns 50 pulinhos e o dia está feito.'],
    noiteSeguidos: n => ['Sua sequência está em ' + n + ' dias', 'Um treino rápido hoje mantém ela.'],
    teste: ['Lembrete de teste', 'É assim que vamos lembrar você de pular.'],
  },
  en: {
    dia: [
      ['Time to jump!', "Ready for today's Ronald Jump?"],
      ['Jumped yet today?', 'Do a quick 50 jumps right now.'],
      ["Let's jump?", 'A little every day makes a difference.'],
      ['Take a jump break', 'Get up, grab your phone and do a few jumps.'],
      ['Your rope is waiting', 'Open the app and jump a little now.']],
    seguidos: n => [n + ' days in a row!', 'Jump today and make it ' + (n + 1) + '.'],
    volta: ['How about jumping today?', 'Start easy: even 50 jumps count.'],
    noite: ["There's still time to jump today", 'A quick 50 jumps and today is done.'],
    noiteSeguidos: n => ['Your streak is at ' + n + ' days', 'A quick workout today keeps it going.'],
    teste: ['Test reminder', "This is how we'll remind you to jump."],
  },
};
// Troca de frase a cada dia. Com sequência, alterna entre a frase do dia e a contagem da sequência.
export function escolherTexto(tipo, lang, { dia = '1970-01-01', seguidos = 0, parado = 0 } = {}) {
  const T = TEXTOS[lang] || TEXTOS.pt, n = Math.floor(Date.parse(dia + 'T00:00:00Z') / 864e5);
  if (tipo === 'teste') return T.teste;
  if (tipo === 'noite') return seguidos >= 2 ? T.noiteSeguidos(seguidos) : T.noite;
  if (seguidos >= 2 && n % 2) return T.seguidos(seguidos);
  if (parado >= 4 && n % 2) return T.volta;
  return T.dia[(n >> 1) % T.dia.length];
}

// ---- datas no fuso de cada pessoa
const fmts = new Map();
function fmt(tz) {
  let f = fmts.get(tz);
  if (!f) fmts.set(tz, f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }));
  return f;
}
export function local(ts, tz) {
  const p = {}; for (const x of fmt(tz).formatToParts(ts)) p[x.type] = x.value;
  const dia = p.year + '-' + p.month + '-' + p.day;
  return { dia, min: +p.hour * 60 + +p.minute, semana: new Date(dia + 'T00:00:00Z').getUTCDay() };
}
const fusoOk = tz => { try { fmt(tz); return true; } catch { return false; } };
const minutos = h => +h.slice(0, 2) * 60 + +h.slice(3);
const menosDias = (dia, n) => new Date(Date.parse(dia + 'T00:00:00Z') - n * 864e5).toISOString().slice(0, 10);
export function resumo(tempos, hoje, tz) { // já treinou hoje? quantos dias seguidos até ontem? há quantos dias está parado?
  const dias = new Set(tempos.map(t => local(t, tz).dia));
  let seguidos = 0; while (dias.has(menosDias(hoje, seguidos + 1))) seguidos++;
  let parado = 0; while (parado < 30 && !dias.has(menosDias(hoje, parado))) parado++;
  return { hoje: dias.has(hoje), seguidos, parado };
}

// ---- criptografia do aviso: só o aparelho da pessoa consegue ler o texto
export function cifrar(texto, p256dh, auth, { par, salt = crypto.randomBytes(16) } = {}) {
  const ua = Buffer.from(p256dh, 'base64url'), segredo = Buffer.from(auth, 'base64url');
  const ec = crypto.createECDH('prime256v1'); if (par) ec.setPrivateKey(par); else ec.generateKeys();
  const pub = ec.getPublicKey(), hkdf = (s, k, info, n) => Buffer.from(crypto.hkdfSync('sha256', k, s, info, n));
  const ikm = hkdf(segredo, ec.computeSecret(ua), Buffer.concat([Buffer.from('WebPush: info\0'), ua, pub]), 32);
  const chave = hkdf(salt, ikm, 'Content-Encoding: aes128gcm\0', 16), nonce = hkdf(salt, ikm, 'Content-Encoding: nonce\0', 12);
  const c = crypto.createCipheriv('aes-128-gcm', chave, nonce), tam = Buffer.alloc(4); tam.writeUInt32BE(4096);
  return Buffer.concat([salt, tam, Buffer.from([pub.length]), pub, c.update(Buffer.concat([Buffer.from(texto), Buffer.from([2])])), c.final(), c.getAuthTag()]);
}
export function assinar(endpoint, vapid, contato, agora = Date.now()) {
  const corpo = b64(JSON.stringify({ typ: 'JWT', alg: 'ES256' })) + '.' + b64(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(agora / 1000) + 12 * 3600, sub: contato }));
  const pub = Buffer.from(vapid.publica, 'base64url');
  const key = crypto.createPrivateKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', d: vapid.privada, x: b64(pub.subarray(1, 33)), y: b64(pub.subarray(33)) } });
  return 'vapid t=' + corpo + '.' + b64(crypto.sign('sha256', Buffer.from(corpo), { key, dsaEncoding: 'ieee-p1363' })) + ', k=' + vapid.publica;
}
function lerVapid(dir) {
  const arq = path.join(dir, 'vapid.json');
  if (fs.existsSync(arq)) return JSON.parse(fs.readFileSync(arq, 'utf8'));
  const ec = crypto.createECDH('prime256v1'); ec.generateKeys();
  const v = { publica: b64(ec.getPublicKey()), privada: b64(Buffer.concat([Buffer.alloc(32), ec.getPrivateKey()]).subarray(-32)) };
  fs.writeFileSync(arq, JSON.stringify(v), { mode: 0o600 }); return v;
}

// ---- pedido vindo do app
export function validar(b) {
  const s = b && b.aparelho || {}; let u;
  try { u = new URL(String(s.endpoint)); } catch { return null; }
  if (u.protocol !== 'https:' || u.port || u.username || String(s.endpoint).length > 1000 || !SERVICOS.test(u.hostname)) return null;
  const chave = Buffer.from(String(s.p256dh || ''), 'base64url'), auth = Buffer.from(String(s.auth || ''), 'base64url');
  if (chave.length !== 65 || auth.length !== 16) return null;
  try { crypto.ECDH.convertKey(chave, 'prime256v1'); } catch { return null; }
  const hora = /^([01]\d|2[0-3]):[0-5]\d$/;
  if (!hora.test(b.hora) || (b.noite && !hora.test(b.noite))) return null;
  const dias = Array.isArray(b.dias) ? [...new Set(b.dias)].filter(d => Number.isInteger(d) && d >= 0 && d <= 6).sort() : [];
  if (!dias.length || typeof b.fuso !== 'string' || b.fuso.length > 60 || !fusoOk(b.fuso)) return null;
  return { aparelho: { endpoint: u.href, p256dh: b64(chave), auth: b64(auth) }, hora: b.hora, noite: b.noite || '', dias, fuso: b.fuso, lang: b.lang === 'en' ? 'en' : 'pt' };
}

export function criarLembretes({ load, persist, json, readBody, limited, log, DATA_DIR, contato, usuario, sessaoValida, temAcesso, temposDe, buscar = (...a) => fetch(...a) }) {
  const dados = load('lembretes.json', {}); // id da conta -> {hora, noite, dias, fuso, lang, feitoDia, feitoNoite, aparelhos: [{endpoint, p256dh, auth, sessao}]}
  const salvar = () => persist('lembretes.json', () => dados);
  const vapid = lerVapid(DATA_DIR);
  const config = r => r ? { hora: r.hora, noite: r.noite, dias: r.dias } : null;

  function tirarAparelho(uid, endpoint) {
    const r = dados[uid]; if (!r) return;
    r.aparelhos = r.aparelhos.filter(a => a.endpoint !== endpoint);
    if (!r.aparelhos.length) delete dados[uid]; // sem aparelho não há o que guardar
    salvar();
  }
  async function enviar(uid, a, [titulo, texto]) {
    try {
      const r = await buscar(a.endpoint, {
        method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10000),
        headers: { Authorization: assinar(a.endpoint, vapid, contato), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: String(TTL), Urgency: 'normal', Topic: 'lembrete' },
        body: cifrar(JSON.stringify({ titulo, texto }), a.p256dh, a.auth),
      });
      if (r.status === 404 || r.status === 410) { tirarAparelho(uid, a.endpoint); return false; } // a pessoa desinstalou ou bloqueou
      if (!r.ok) console.error('Lembrete não enviado: ' + new URL(a.endpoint).hostname + ' respondeu ' + r.status);
      return r.ok;
    } catch (e) { console.error('Lembrete não enviado:', e.message); return false; }
  }

  let rodando = false;
  async function verificar(agora = Date.now()) {
    if (rodando) return 0; rodando = true;
    let enviados = 0; const fila = [];
    try {
      for (const [uid, r] of Object.entries(dados)) {
        const u = usuario(uid); if (!u) { delete dados[uid]; salvar(); continue; }
        const l = local(agora, r.fuso); if (!r.dias.includes(l.semana)) continue;
        const naHora = h => h && l.min >= minutos(h) && l.min - minutos(h) < JANELA;
        const tipo = naHora(r.hora) && r.feitoDia !== l.dia ? 'dia' : naHora(r.noite) && r.feitoNoite !== l.dia ? 'noite' : '';
        if (!tipo) continue;
        r[tipo === 'dia' ? 'feitoDia' : 'feitoNoite'] = l.dia; salvar(); // marca antes de enviar: melhor perder um aviso do que repetir
        const s = resumo(temposDe(uid), l.dia, r.fuso);
        if (s.hoje || !temAcesso(u)) continue;
        const vivos = r.aparelhos.filter(a => sessaoValida(a.sessao, uid)); // saiu da conta naquele aparelho = não avisa mais lá
        if (vivos.length !== r.aparelhos.length) { r.aparelhos = vivos; if (!vivos.length) delete dados[uid]; salvar(); }
        const txt = escolherTexto(tipo, r.lang, { dia: l.dia, ...s });
        for (const a of vivos) fila.push([uid, a, txt]);
      }
      const operario = async () => { for (let x; (x = fila.shift());) if (await enviar(...x)) enviados++; };
      await Promise.all(Array.from({ length: 20 }, operario));
    } catch (e) { console.error('Lembretes:', e.message); } finally { rodando = false; }
    if (enviados) log('lembretes', '', enviados + ' enviados');
    return enviados;
  }
  setInterval(verificar, 30000).unref();

  async function rota(req, res, p, m, u, sessao) {
    if (limited('lemb:' + u.id, 120, 36e5)) return json(res, 429, { erro: 'Muitas tentativas. Tente mais tarde.' });
    const b = await readBody(req);
    if (p === '/api/lembrete' && m === 'POST') {
      const v = validar(b); if (!v) return json(res, 400, { erro: 'Não foi possível ligar os lembretes neste aparelho.' });
      for (const id of Object.keys(dados)) if (id !== u.id && dados[id].aparelhos.some(a => a.endpoint === v.aparelho.endpoint)) tirarAparelho(id, v.aparelho.endpoint); // o aparelho é de quem entrou por último
      const { aparelho, ...novo } = v, antes = dados[u.id], l = local(Date.now(), v.fuso);
      const r = { feitoDia: '', feitoNoite: '', aparelhos: [], ...antes, ...novo };
      // horário novo que já passou hoje: começa amanhã, em vez de avisar no mesmo instante
      if (!antes || antes.hora !== v.hora) r.feitoDia = l.min > minutos(v.hora) ? l.dia : '';
      if (v.noite && (!antes || antes.noite !== v.noite)) r.feitoNoite = l.min > minutos(v.noite) ? l.dia : '';
      r.aparelhos = [...r.aparelhos.filter(a => a.endpoint !== aparelho.endpoint && a.sessao !== sessao), { ...aparelho, sessao }].slice(-MAX_APARELHOS);
      dados[u.id] = r; salvar();
      return json(res, 200, { ok: true, lembrete: config(r) });
    }
    if (p === '/api/lembrete' && m === 'DELETE') { tirarAparelho(u.id, String(b.endpoint || '')); return json(res, 200, { ok: true }); }
    if (p === '/api/lembrete/teste' && m === 'POST') {
      if (limited('lembT:' + u.id, 10, 36e5)) return json(res, 429, { erro: 'Muitos testes seguidos. Tente mais tarde.' });
      const r = dados[u.id], a = r && r.aparelhos.find(x => x.endpoint === b.endpoint);
      if (!a) return json(res, 409, { erro: 'Ligue os lembretes de novo neste aparelho.' });
      return await enviar(u.id, a, escolherTexto('teste', r.lang)) ? json(res, 200, { ok: true }) : json(res, 502, { erro: 'O aviso não saiu. Desligue e ligue os lembretes e tente de novo.' });
    }
    return json(res, 404, { erro: 'Não encontrado' });
  }
  return {
    rota, verificar,
    doUsuario: uid => ({ chave: vapid.publica, config: config(dados[uid]) }),
    apagar: uid => { if (dados[uid]) { delete dados[uid]; salvar(); } },
    exportar: uid => { const r = dados[uid]; return r ? { horario: r.hora, segundoAviso: r.noite || null, diasDaSemana: r.dias, fuso: r.fuso, aparelhos: r.aparelhos.length } : null; },
  };
}
