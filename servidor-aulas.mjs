// Aulas em vídeo: lista, permissões e envio. Os vídeos NÃO ficam neste servidor: ficam no Bunny Stream, que prepara a imagem
// para cada conexão. Aqui só guardamos título, nível, ordem e quem pode ver (aulas.json, junto com os outros dados).
// Variáveis no Railway (sem elas o app funciona igual e a aba Aulas não aparece):
//   DONO_EMAIL       e-mail da conta do app que pode colocar aulas (mais de um: separe por vírgula). Crie a conta ANTES da variável.
//   BUNNY_LIBRARY    número da biblioteca (Stream > API > Video Library ID)
//   BUNNY_API_KEY    chave da biblioteca (Stream > API > API Key)
//   BUNNY_TOKEN_KEY  chave de "Token authentication" (Stream > Security), que impede o vídeo de ser aberto fora do app
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const BIB = (process.env.BUNNY_LIBRARY || '').trim(), CHAVE = (process.env.BUNNY_API_KEY || '').trim(), CHAVE_VER = (process.env.BUNNY_TOKEN_KEY || '').trim();
// os três endereços só mudam nos testes automáticos
const API = process.env.BUNNY_API_URL || 'https://video.bunnycdn.com';
const PLAYER = process.env.BUNNY_PLAYER_URL || 'https://player.mediadelivery.net';
const LIGADO = /^\d+$/.test(BIB) && !!CHAVE && !!CHAVE_VER;
export const ORIGEM_ENVIO = new URL(API).origin, ORIGEM_PLAYER = new URL(PLAYER).origin;
const DONOS = new Set((process.env.DONO_EMAIL || '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean));
export const ehDonoEmail = email => DONOS.has(String(email || '').toLowerCase());

const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const texto = (s, n) => String(s ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(0, n);
const HORAS_VER = 6, HORAS_ENVIO = 24, DIAS_NOVA = 14;

export function criarAulas({ load, persist, json, readBody, limited, temAcesso, log, DATA_DIR }) {
  let aulas = load('aulas.json', []); // {id, video, t, d, n, gratis, avisar, ativa, estado: enviando|preparando|pronta|erro, s, capa, criada, em}
  if (!Array.isArray(aulas)) aulas = [];
  const salvar = () => persist('aulas.json', () => aulas);
  const CAPAS = path.join(DATA_DIR, 'aulas-capas');
  const arqCapa = a => path.join(CAPAS, a.id + '.jpg');

  async function bunny(metodo, caminho, corpo) {
    const r = await fetch(API + '/library/' + BIB + '/videos' + caminho, { method: metodo, headers: { AccessKey: CHAVE, Accept: 'application/json', ...(corpo ? { 'Content-Type': 'application/json' } : {}) }, body: corpo ? JSON.stringify(corpo) : undefined, signal: AbortSignal.timeout(12000) });
    if (!r.ok) { const e = new Error('bunny ' + r.status); e.status = r.status; throw e; }
    return r.json().catch(() => ({}));
  }
  function assinarEnvio(a) { // autoriza o navegador do dono a mandar este vídeo direto para o Bunny, sem a chave sair daqui
    const expira = Math.floor(Date.now() / 1000) + HORAS_ENVIO * 3600;
    return { url: API + '/tusupload', cabecalhos: { AuthorizationSignature: sha(BIB + CHAVE + expira + a.video), AuthorizationExpire: String(expira), LibraryId: BIB, VideoId: a.video } };
  }
  // Pergunta ao Bunny se os vídeos em preparo já ficaram prontos (no máximo a cada 10 s, e só quando alguém abre a lista).
  let conferido = 0, conferindo = null;
  function conferir() {
    if (!LIGADO || conferindo) return conferindo;
    const falta = aulas.filter(a => a.estado === 'enviando' || a.estado === 'preparando');
    if (!falta.length || Date.now() - conferido < 10000) return null;
    conferido = Date.now();
    return conferindo = (async () => {
      let mudou = false;
      for (const a of falta.slice(0, 20)) {
        try {
          const v = await bunny('GET', '/' + a.video), st = +v.status;
          const estado = st === 4 ? 'pronta' : st === 5 || st === 6 ? 'erro' : st >= 1 ? 'preparando' : a.estado;
          if (estado === 'pronta') { a.s = Math.round(+v.length || 0); a.capa = /^https?:\/\//.test(v.thumbnailUrl || '') ? v.thumbnailUrl : ''; a.em = a.em || Date.now(); }
          if (estado !== a.estado) { a.estado = estado; mudou = true; }
        } catch (e) { if (e.status === 404) { a.estado = 'erro'; mudou = true; } else break; } // Bunny fora do ar: tenta na próxima
      }
      if (mudou) salvar();
    })().finally(() => { conferindo = null; });
  }
  const livre = (a, u) => a.gratis || (!!u && temAcesso(u)); // aula paga exige conta, mesmo com a cobrança desligada
  const mostrar = (a, u, dono) => ({ id: a.id, t: a.t, d: a.d, n: a.n, s: a.s || 0, gratis: a.gratis, livre: dono || livre(a, u), capa: !!a.capa, em: a.em || 0, nova: a.avisar && !!a.em && Date.now() - a.em < DIAS_NOVA * 864e5, ...(dono ? { ativa: a.ativa, estado: a.estado, avisar: a.avisar } : {}) });
  function campos(b, a = {}) {
    const t = 't' in b ? texto(b.t, 80) : a.t, n = 'n' in b ? +b.n : a.n;
    if (!t) return { erro: 'Escreva o título da aula.' };
    if (![0, 1, 2].includes(n)) return { erro: 'Escolha o nível da aula.' };
    return { t, n, d: 'd' in b ? texto(b.d, 600) : a.d || '', gratis: 'gratis' in b ? b.gratis === true : !!a.gratis, avisar: 'avisar' in b ? b.avisar === true : !!a.avisar, ativa: 'ativa' in b ? b.ativa === true : a.ativa !== false };
  }

  async function rota(req, res, p, m, u, ip) { // só recebe endereços que começam com /api/aulas; u = conta de quem pede, ou null
    const dono = !!u && ehDonoEmail(u.email), nao = () => json(res, 404, { erro: 'Aula não encontrada.' });
    if (p === '/api/aulas' && m === 'GET') {
      const c = conferir(); if (c && dono) await c;
      const vis = dono ? aulas : aulas.filter(a => a.ativa && a.estado === 'pronta');
      return json(res, 200, { aulas: vis.map(a => mostrar(a, u, dono)), dono, ligado: LIGADO });
    }
    const x = /^\/api\/aulas\/([a-f0-9]{16})(?:\/(capa|ver|mover))?$/.exec(p), a = x && aulas.find(y => y.id === x[1]), acao = x && x[2];
    if (acao === 'capa' && m === 'GET') { // a imagem passa por aqui e fica guardada: o app não precisa chamar outro site para montar a lista
      if (!a || !a.capa) return nao();
      let buf; try { buf = await fs.promises.readFile(arqCapa(a)); } catch {
        if (limited('capa:' + a.id, 6, 6e4)) return nao();
        try {
          const r = await fetch(a.capa, { headers: { Referer: ORIGEM_PLAYER + '/' }, signal: AbortSignal.timeout(12000) });
          buf = r.ok ? Buffer.from(await r.arrayBuffer()) : null;
          if (!buf || buf.length > 3e6 || buf[0] !== 0xff || buf[1] !== 0xd8) return nao();
          fs.mkdirSync(CAPAS, { recursive: true }); fs.writeFileSync(arqCapa(a), buf, { mode: 0o600 });
        } catch { return nao(); }
      }
      res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Content-Length': buf.length, 'Cache-Control': 'public, max-age=86400' }); return res.end(buf);
    }
    if (acao === 'ver' && m === 'POST') {
      if (!a || !LIGADO || a.estado !== 'pronta' || (!a.ativa && !dono)) return nao();
      if (!dono && !livre(a, u)) return u ? json(res, 402, { erro: 'Esta aula é para assinantes.', semAcesso: true }) : json(res, 401, { erro: 'Entre na sua conta para ver esta aula.' });
      if (limited('ver:' + (u ? u.id : ip), 120, 36e5)) return json(res, 429, { erro: 'Muitas tentativas. Tente mais tarde.' });
      const expira = Math.floor(Date.now() / 1000) + HORAS_VER * 3600; // o endereço do vídeo vence: copiar e repassar o link não adianta por muito tempo
      return json(res, 200, { url: PLAYER + '/embed/' + BIB + '/' + a.video + '?token=' + sha(CHAVE_VER + a.video + expira) + '&expires=' + expira + '&autoplay=false&preload=true' });
    }
    // daqui para baixo, só o dono
    if (!dono) return json(res, u ? 403 : 401, { erro: u ? 'Só o dono do app pode mudar as aulas.' : 'Faça login para continuar.' });
    if (p === '/api/aulas' && m === 'POST') {
      if (!LIGADO) return json(res, 503, { erro: 'Falta ligar o serviço de vídeo no Railway.' });
      if (limited('aula:' + u.id, 60, 36e5)) return json(res, 429, { erro: 'Muitos envios. Tente mais tarde.' });
      const c = campos(await readBody(req)); if (c.erro) return json(res, 400, c);
      let v; try { v = await bunny('POST', '', { title: c.t }); } catch (e) { log('aula_bunny', ip, e.message); return json(res, 502, { erro: e.status === 401 ? 'O Bunny recusou a chave. Confira BUNNY_API_KEY no Railway.' : 'O serviço de vídeo não respondeu. Tente de novo.' }); }
      if (!/^[a-f0-9-]{36}$/i.test(v.guid || '')) return json(res, 502, { erro: 'O serviço de vídeo não respondeu. Tente de novo.' });
      const nova = { id: crypto.randomBytes(8).toString('hex'), video: v.guid, ...c, estado: 'enviando', s: 0, capa: '', criada: Date.now(), em: 0 };
      aulas.push(nova); salvar(); log('aula_nova', ip);
      return json(res, 200, { aula: mostrar(nova, u, true), envio: assinarEnvio(nova) });
    }
    if (!a) return nao();
    if (!acao && m === 'PATCH') { const c = campos(await readBody(req), a); if (c.erro) return json(res, 400, c); Object.assign(a, c); salvar(); return json(res, 200, { aula: mostrar(a, u, true) }); }
    if (acao === 'mover' && m === 'POST') { // sobe ou desce dentro do mesmo nível
      const passo = (await readBody(req)).passo === 1 ? 1 : -1, i = aulas.indexOf(a);
      let j = i + passo; while (aulas[j] && aulas[j].n !== a.n) j += passo;
      if (aulas[j]) { aulas[i] = aulas[j]; aulas[j] = a; salvar(); }
      return json(res, 200, { ok: true });
    }
    if (!acao && m === 'DELETE') {
      if (LIGADO) try { await bunny('DELETE', '/' + a.video); } catch (e) { if (e.status !== 404) return json(res, 502, { erro: 'O serviço de vídeo não respondeu. Tente de novo.' }); }
      aulas = aulas.filter(y => y !== a); salvar(); fs.rm(arqCapa(a), { force: true }, () => {}); log('aula_excluida', ip);
      return json(res, 200, { ok: true });
    }
    return nao();
  }
  return { rota, lista: () => aulas, restaurar(l) { // backup: só acrescenta aulas que não existem aqui
    let n = 0; for (const y of Array.isArray(l) ? l : []) if (y && /^[a-f0-9]{16}$/.test(y.id) && /^[a-f0-9-]{36}$/i.test(y.video) && !aulas.some(z => z.id === y.id)) { const c = campos(y); if (c.erro) continue; aulas.push({ id: y.id, video: y.video, ...c, estado: 'preparando', s: 0, capa: '', criada: +y.criada || Date.now(), em: +y.em || 0 }); n++; }
    if (n) salvar(); return n;
  } };
}
