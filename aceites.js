// Painel do dono do app: consulta os aceites do contrato (LGPD). A senha é a variável ADMIN_TOKEN do Railway;
// fica só na memória desta página, então é pedida de novo a cada abertura.
(() => {
  const $ = id => document.getElementById(id), POR_VEZ = 100;
  let senha = '', dados = null, filtro = 'todos', limite = POR_VEZ;
  const el = (tag, txt, cls) => { const e = document.createElement(tag); if (txt != null) e.textContent = txt; if (cls) e.className = cls; return e; };
  const quando = t => new Date(t).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }), sim = v => (v ? 'Sim' : 'Não');
  const ONDE = { cadastro: 'Ao criar a conta', app: 'Tela de aceite', perfil: 'Mudou no Perfil' };
  const ultimo = c => c.aceites[c.aceites.length - 1];
  const primeiro = c => c.aceites.find(a => a.versao === ultimo(c).versao); // quando aceitou a versão mais recente dele
  const emDia = c => !!ultimo(c) && ultimo(c).versao === dados.versao;
  const FILTROS = { todos: ['Todos', () => true], ok: ['Aceitaram', emDia], falta: ['Faltam aceitar', c => !emDia(c)] };

  async function pedir(rota) {
    const r = await fetch(rota, { headers: { Authorization: 'Bearer ' + senha }, cache: 'no-store' });
    if (!r.ok) {
      if (r.status === 404 && rota.endsWith('/aceites')) throw new Error('O painel ainda não foi ligado: falta criar a senha ADMIN_TOKEN no Railway.');
      throw new Error((await r.json().catch(() => ({}))).erro || 'Não foi possível carregar.');
    }
    return r;
  }
  function baixar(blob, nome) {
    const a = el('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  async function baixarRota(botao, rota, nome) {
    const antes = botao.textContent; botao.disabled = true;
    try { baixar(await (await pedir(rota)).blob(), nome); botao.textContent = antes; } catch (e) { botao.textContent = e.message; }
    botao.disabled = false;
  }
  function tabela(alvo, cab, linhas) {
    const tr = (cs, t) => { const l = el('tr'); for (const c of cs) { const x = el(t); x.append(c); l.append(x); } return l; };
    alvo.replaceChildren(tr(cab, 'th'), ...linhas.map(l => tr(l, 'td')));
  }
  function pessoa(c) {
    const li = el('li'), d = el('details'), s = el('summary'), quem = el('div'), corpo = el('div'), u = ultimo(c);
    quem.append(el('b', c.nome), el('span', c.email, 'e'));
    s.append(quem, el('span', emDia(c) ? 'Aceitou em ' + quando(primeiro(c).em) : u ? 'Aceitou só a versão ' + u.versao : 'Ainda não respondeu', 'sit' + (emDia(c) ? '' : ' falta')));
    d.append(s, corpo); li.append(d);
    d.addEventListener('toggle', () => {
      if (!d.open || corpo.firstChild) return;
      corpo.append(el('p', 'Conta criada em ' + quando(c.criada), 'mut'));
      if (!u) return;
      const caixa = el('div', null, 'rolar'), t = el('table'), b = el('button', 'Baixar comprovante'); b.type = 'button';
      tabela(t, ['Data', 'Versão', 'Onde', 'Guardar peso', 'Ranking', 'Código do texto'], c.aceites.slice().reverse().map(a => [quando(a.em), a.versao, ONDE[a.via] || a.via, sim(a.peso), sim(a.ranking), a.codigo]));
      caixa.append(t); const ac = el('div', null, 'acoes'); ac.append(b); corpo.append(caixa, ac);
      b.addEventListener('click', () => baixarRota(b, '/api/admin/comprovante?id=' + encodeURIComponent(c.id), 'comprovante-' + c.email.replace(/[^a-z0-9]+/gi, '-') + '.html'));
    });
    return li;
  }
  function filtrados() {
    const q = $('busca').value.trim().toLowerCase();
    return dados.contas.filter(c => FILTROS[filtro][1](c) && (!q || c.nome.toLowerCase().includes(q) || c.email.includes(q)));
  }
  function mostrar() {
    $('filtros').replaceChildren(...Object.entries(FILTROS).map(([k, [nome, f]]) => {
      const b = el('button', nome + ' (' + dados.contas.filter(f).length + ')'); b.type = 'button'; b.dataset.k = k; b.setAttribute('aria-pressed', k === filtro);
      return b;
    }));
    const l = filtrados();
    $('lista').replaceChildren(...l.slice(0, limite).map(pessoa));
    $('vazio').hidden = l.length > 0; $('mais').hidden = l.length <= limite;
  }
  $('filtros').addEventListener('click', e => {
    const k = e.target.dataset.k; if (!k) return;
    filtro = k; limite = POR_VEZ; mostrar(); $('filtros').querySelector('[data-k=' + k + ']').focus();
  });
  $('busca').addEventListener('input', () => { limite = POR_VEZ; mostrar(); });
  $('mais').addEventListener('click', () => { limite += POR_VEZ; mostrar(); });
  // aspas duplicadas, e apóstrofo antes de = + - @ para a planilha não tratar um nome como fórmula
  const cel = v => '"' + String(v).replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""') + '"';
  const planilha = (linhas, nome) => baixar(new Blob(['\ufeff' + linhas.map(l => l.map(cel).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' }), nome);
  $('csv').addEventListener('click', () => {
    const linhas = [['Nome', 'E-mail', 'Data', 'Versão', 'Onde', 'Tem 18 anos ou mais', 'Aceitou o contrato', 'Guardar peso', 'Ranking', 'Código do texto']];
    for (const c of filtrados()) {
      if (!c.aceites.length) linhas.push([c.nome, c.email, 'Ainda não respondeu', '', '', '', '', '', '', '']);
      for (const a of c.aceites) linhas.push([c.nome, c.email, quando(a.em), a.versao, ONDE[a.via] || a.via, sim(a.maior18), sim(a.contrato), sim(a.peso), sim(a.ranking), a.codigo]);
    }
    planilha(linhas, 'aceites-ronald-jump.csv');
  });

  // Kids: registros sem nome, achados pelo código
  let limiteKids = POR_VEZ;
  const CAB_KIDS = ['Código', 'Autorizado em', 'Versão', 'Situação', 'Código do texto'];
  const linhaKids = k => [k.codigo, quando(k.em), k.versao.replace('kids-', ''), k.retirado ? 'Retirada em ' + quando(k.retirado) : 'Valendo', k.texto];
  const limpo = s => s.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const kidsFiltrados = () => { const q = limpo($('kidsBusca').value); return dados.kids.filter(k => limpo(k.codigo).includes(q)); };
  function mostrarKids() {
    const l = kidsFiltrados(), fora = dados.kids.filter(k => k.retirado).length;
    $('kidsTotal').textContent = dados.kids.length + ' no total: ' + (dados.kids.length - fora) + ' valendo e ' + fora + (fora === 1 ? ' retirada.' : ' retiradas.');
    tabela($('kids'), CAB_KIDS, l.slice(0, limiteKids).map(linhaKids));
    $('kids').hidden = !l.length; $('kidsVazio').hidden = l.length > 0; $('kidsMais').hidden = l.length <= limiteKids;
  }
  $('kidsBusca').addEventListener('input', () => { limiteKids = POR_VEZ; mostrarKids(); });
  $('kidsMais').addEventListener('click', () => { limiteKids += POR_VEZ; mostrarKids(); });
  $('kidsCsv').addEventListener('click', () => planilha([CAB_KIDS, ...kidsFiltrados().map(linhaKids)], 'autorizacoes-ronald-jump-kids.csv'));
  $('sair').addEventListener('click', () => location.reload());
  $('entrar').addEventListener('submit', async e => {
    e.preventDefault(); $('erro').textContent = ''; senha = $('senha').value.trim();
    try { dados = await (await pedir('/api/admin/aceites')).json(); } catch (x) { $('erro').textContent = x.message; return; }
    dados.contas.sort((a, b) => ((ultimo(b) || {}).em || 0) - ((ultimo(a) || {}).em || 0) || b.criada - a.criada);
    $('senha').value = ''; $('entrar').hidden = true; $('painel').hidden = false; mostrar();
    dados.kids.sort((a, b) => b.em - a.em); mostrarKids();
    tabela($('textos'), ['Versão', 'Texto', 'Primeiro aceite', 'Código do texto'], dados.textos.sort((a, b) => b.desde - a.desde).map(d => {
      const b = el('button', 'Baixar'); b.type = 'button';
      b.addEventListener('click', () => baixarRota(b, '/api/admin/texto?codigo=' + d.codigo, 'contrato-versao-' + d.versao + '.html'));
      return [d.versao.replace('kids-', 'Kids '), b, quando(d.desde), d.codigo];
    }));
  });
})();
