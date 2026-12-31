// Aba Aulas: lista para o aluno, aula aberta e a tela em que o dono do app coloca os vídeos.
// O vídeo vai do aparelho do dono direto para o Bunny (envio em pedaços que continua de onde parou) e toca pelo player deles.
// As aulas já vistas ficam só neste celular: nada novo sobre a pessoa é guardado no servidor.
import { t, tt } from "./i18n.js";

const NIVEIS = ["Iniciante", "Intermediário", "Avançado"];
const PEDACO = 32 * 1024 * 1024;
const svg = (d, extra = "") => `<svg viewBox="0 0 24 24" aria-hidden="true" ${extra}>${d}</svg>`;
const PLAY = svg('<path d="M7 4v16l13-8z"/>', 'class="cheio"');
const CADEADO = svg('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>');
const VISTA = svg('<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>');
const SETA = svg('<path d="m9 5 7 7-7 7"/>');
const VOLTAR = svg('<path d="m15 5-7 7 7 7"/>');
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
const min = (s) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
const b64 = (s) => btoa(String.fromCharCode(...new TextEncoder().encode(s)));

// Envio retomável (protocolo TUS 1.0): cria, manda em pedaços e, se a internet cair, pergunta até onde chegou e continua.
async function enviarVideo(arquivo, envio, titulo, progresso) {
  const base = { ...envio.cabecalhos, "Tus-Resumable": "1.0.0" };
  const pedir = (metodo, url, cab, corpo, aoSubir) => new Promise((ok, no) => {
    const x = new XMLHttpRequest();
    x.open(metodo, url);
    for (const [k, v] of Object.entries({ ...base, ...cab })) x.setRequestHeader(k, v);
    if (aoSubir) x.upload.onprogress = (e) => aoSubir(e.loaded);
    x.onload = () => (x.status >= 200 && x.status < 300 ? ok(x) : no(Object.assign(new Error("envio " + x.status), { status: x.status })));
    x.onerror = x.ontimeout = () => no(new Error("rede"));
    x.send(corpo || null);
  });
  const insistir = async (f) => { // até ~2 minutos sem internet antes de desistir
    for (let n = 0; ; n++) {
      try { return await f(n); } catch (e) {
        if (n >= 9 || (e.status >= 400 && e.status < 500 && ![408, 409, 423, 429].includes(e.status))) throw e;
        await espera(Math.min(1000 * 2 ** n, 20000));
      }
    }
  };
  const criado = await insistir(() => pedir("POST", envio.url, { "Upload-Length": String(arquivo.size), "Upload-Metadata": `filetype ${b64(arquivo.type || "video/mp4")},title ${b64(titulo)}` }));
  const url = new URL(criado.getResponseHeader("Location"), envio.url).href;
  let feito = 0;
  while (feito < arquivo.size) {
    feito = await insistir(async (n) => {
      if (n) { const r = await pedir("HEAD", url, {}); feito = +r.getResponseHeader("Upload-Offset") || 0; if (feito >= arquivo.size) return feito; }
      const r = await pedir("PATCH", url, { "Upload-Offset": String(feito), "Content-Type": "application/offset+octet-stream" }, arquivo.slice(feito, feito + PEDACO), (k) => progresso(Math.min(1, (feito + k) / arquivo.size)));
      return +r.getResponseHeader("Upload-Offset") || Math.min(feito + PEDACO, arquivo.size);
    });
    progresso(feito / arquivo.size);
  }
}

export function criarAulas({ $, api, apiBase, store, esc, toast, show, temConta, precisaComprar, comprar }) {
  let dados = store.get("rj.aulas", null) || { aulas: [], dono: false, ligado: true };
  let filtro = -1, modo = "aluno", form = null, fila = [], enviando = false, relogio = 0, aberta = null, confirmar = "";
  const vistas = () => new Set(store.get("rj.aulasVistas", []));
  const marcar = (id, sim) => { const v = vistas(); sim ? v.add(id) : v.delete(id); store.set("rj.aulasVistas", [...v]); };
  const novas = () => dados.aulas.filter((a) => a.nova && a.em > store.get("rj.aulasAviso", 0) && a.ativa !== false && !vistas().has(a.id));
  const nivel = (n) => t(NIVEIS[n] || NIVEIS[0]);
  const capa = (a) => (a.capa ? `<img src="${esc(apiBase)}/api/aulas/${a.id}/capa" alt="" loading="lazy">` : '<img class="semCapa" src="/icons/logo.png" alt="">');

  function menu() {
    $("navAulas").hidden = !(dados.aulas.length || dados.dono);
    $("navAulas").classList.toggle("ponto", !dados.dono && novas().length > 0);
  }
  async function carregar() {
    const r = await api("/api/aulas").catch(() => null);
    if (r && r.ok && Array.isArray(r.d.aulas)) { dados = r.d; store.set("rj.aulas", { ...dados, dono: false, aulas: dados.aulas.filter((a) => a.ativa !== false && (!a.estado || a.estado === "pronta")) }); }
    menu();
    return !!(r && r.ok);
  }

  // ---- aluno
  function linha(a, v) {
    const etiqueta = a.nova && !v.has(a.id) ? `<span class="auTag nova">${esc(t("Nova"))}</span>` : a.gratis && (precisaComprar() || !temConta()) ? `<span class="auTag gratis">${esc(t("Grátis"))}</span>` : `<span class="auTag">${esc(nivel(a.n))}</span>`;
    const dica = !a.livre ? t("Só para assinantes") : v.has(a.id) ? t("Aula vista") : "";
    return `<button class="auLinha" type="button" data-aula="${a.id}"><span class="auMini">${capa(a)}<i>${min(a.s)}</i></span><span class="auTx"><b>${esc(a.t)}</b>${etiqueta}</span><span class="auIc${a.livre && v.has(a.id) ? " ok" : ""}">${!a.livre ? CADEADO : v.has(a.id) ? VISTA : SETA}${dica ? `<span class="so-leitor">${esc(dica)}</span>` : ""}</span></button>`;
  }
  function desenharAluno() {
    const l = dados.aulas.filter((a) => a.ativa !== false && (!a.estado || a.estado === "pronta")), v = vistas(), nv = novas();
    let h = "";
    if (dados.dono) h += `<button class="btn ghost" type="button" data-au="dono">${esc(t("Colocar e organizar aulas"))}</button>`;
    if (!l.length) { $("auCorpo").innerHTML = h + `<p class="muted auVazio">${esc(t("As aulas aparecem aqui assim que forem publicadas."))}</p>`; $("auConta").textContent = ""; return; }
    $("auConta").textContent = tt`${l.filter((a) => v.has(a.id)).length} de ${l.length} vistas`;
    const nova = nv.sort((a, b) => b.em - a.em)[0], d = nova || l.find((a) => a.livre && !v.has(a.id)) || l[0];
    h += `<button class="auHero" type="button" data-aula="${d.id}">${capa(d)}<span class="auSombra"></span><span class="auHeroTx"><span class="auTag nova">${esc(nova ? t("Aula nova") : v.has(d.id) ? t("Ver de novo") : t("Sua próxima aula"))}</span><b>${esc(d.t)}</b><small>${esc(nivel(d.n))}, ${min(d.s)} min</small></span><span class="auPlay">${d.livre ? PLAY : CADEADO}</span></button>`;
    const usados = NIVEIS.map((_, i) => i).filter((i) => l.some((a) => a.n === i));
    if (!usados.includes(filtro)) filtro = -1;
    if (usados.length > 1) h += `<div class="chips auFiltros">${[-1, ...usados].map((i) => `<button class="chip" type="button" data-nivel="${i}" aria-checked="${filtro === i}" role="radio">${esc(i < 0 ? t("Todas") : nivel(i))}</button>`).join("")}</div>`;
    for (const i of usados) if (filtro < 0 || filtro === i) h += `<h2 class="auNivel">${esc(nivel(i))}</h2>` + l.filter((a) => a.n === i).map((a) => linha(a, v)).join("");
    $("auCorpo").innerHTML = h;
  }

  // ---- aula aberta
  function fechar() {
    if (!aberta) return;
    aberta = null; $("aulaTela").hidden = true; $("aulaTela").innerHTML = ""; $("screens").inert = $("nav").inert = false;
    desenhar();
  }
  async function abrir(id) {
    const a = dados.aulas.find((x) => x.id === id); if (!a) return;
    if (!a.livre) return bloqueada(a);
    aberta = id;
    if (a.nova) store.set("rj.aulasAviso", Math.max(a.em, store.get("rj.aulasAviso", 0)));
    const visivel = dados.aulas.filter((x) => x.livre && x.id !== id && x.ativa !== false && (!x.estado || x.estado === "pronta")), v = vistas();
    const depois = dados.aulas.indexOf(a), prox = visivel.find((x) => dados.aulas.indexOf(x) > depois && !v.has(x.id)) || visivel.find((x) => !v.has(x.id));
    $("aulaTela").innerHTML = `<div class="auVideo"><button class="auVolta" type="button" data-au="fechar" aria-label="${esc(t("Voltar para as aulas"))}">${VOLTAR}</button><div class="auMoldura" id="auMoldura"><p>${esc(t("Abrindo o vídeo…"))}</p></div></div><div class="auDet"><span class="auTag">${esc(nivel(a.n))}</span><h2 id="aulaTit">${esc(a.t)}</h2>${a.d ? `<p>${esc(a.d)}</p>` : ""}<button class="btn" type="button" data-au="treinar">${esc(t("Treinar agora com a câmera"))}</button><button class="btn ghost" type="button" id="auVista">${esc(v.has(id) ? t("Aula vista") : t("Marcar como vista"))}</button>${prox ? `<h2 class="auNivel">${esc(t("Próxima aula"))}</h2>${linha(prox, v)}` : ""}</div>`;
    $("aulaTela").hidden = false; $("aulaTela").scrollTop = 0; $("screens").inert = $("nav").inert = true;
    $("aulaTela").querySelector(".auVolta").focus();
    $("auVista").onclick = () => { const sim = !vistas().has(id); marcar(id, sim); $("auVista").textContent = sim ? t("Aula vista") : t("Marcar como vista"); };
    menu();
    const r = await api(`/api/aulas/${id}/ver`, { method: "POST" }).catch(() => null);
    if (aberta !== id) return;
    if (!r || !r.ok || !/^https?:\/\//.test(r.d.url || "")) { $("auMoldura").innerHTML = `<p>${esc((r && r.d.erro) || t("Sem conexão. Tente de novo."))}</p>`; return; }
    const f = document.createElement("iframe");
    f.src = r.d.url; f.title = a.t; f.allow = "fullscreen; picture-in-picture; encrypted-media; autoplay"; f.allowFullscreen = true; f.referrerPolicy = "strict-origin-when-cross-origin";
    $("auMoldura").replaceChildren(f);
    f.dataset.aula = id;
  }
  // O player avisa quando o vídeo termina (padrão player.js): aí a aula fica marcada como vista sozinha.
  addEventListener("message", (e) => {
    const f = $("aulaTela").querySelector && $("aulaTela").querySelector("iframe");
    if (!f || e.source !== f.contentWindow || e.origin !== new URL(f.src).origin) return;
    let m = e.data; try { if (typeof m === "string") m = JSON.parse(m); } catch { return; }
    if (!m || m.context !== "player.js") return;
    if (m.event === "ready") f.contentWindow.postMessage(JSON.stringify({ context: "player.js", version: "0.0.11", method: "addEventListener", value: "ended", listener: "rj" }), e.origin);
    if (m.event === "ended" && f.dataset.aula === aberta) { marcar(aberta, true); $("auVista").textContent = t("Aula vista"); }
  });
  function bloqueada(a) {
    if (!temConta()) { toast(t("Entre na sua conta para ver esta aula.")); return setTimeout(() => { location.href = "/entrar.html"; }, 1200); }
    toast(t("Esta aula é para assinantes."));
    comprar();
  }

  // ---- tela do dono
  const vazio = () => ({ id: "", t: "", d: "", n: 0, gratis: false, avisar: true });
  const ESTADOS = { enviando: "Envio não terminou", preparando: "O vídeo está sendo preparado", erro: "O vídeo falhou. Exclua e envie de novo" };
  function filaHtml() {
    return fila.map((f) => `<li><b>${esc(f.t)}</b><span>${esc(f.erro || (f.ok ? t("Enviado") : f.p ? Math.floor(f.p * 100) + "%" : t("Na fila")))}</span><i style="width:${f.ok ? 100 : Math.floor((f.p || 0) * 100)}%"></i></li>`).join("");
  }
  function desenharDono() {
    const f = form || (form = vazio()), n = f.arquivos ? f.arquivos.length : 0;
    $("auConta").textContent = "";
    const escolha = (campo, op) => `<div class="auDois">${op.map(([val, tx]) => `<button type="button" data-campo="${campo}" data-val="${val}" aria-pressed="${String(f[campo]) === String(val)}">${esc(tx)}</button>`).join("")}</div>`;
    $("auCorpo").innerHTML = `<button class="btn ghost" type="button" data-au="aluno">${esc(t("Ver como o aluno vê"))}</button>
${dados.ligado ? "" : `<p class="aviso-conta">${esc(t("Falta ligar o serviço de vídeo no Railway."))}</p>`}
<ul class="auFila" id="auFila" ${fila.length ? "" : "hidden"}>${filaHtml()}</ul>
<div class="cartao"><h2 class="sub">${esc(f.id ? t("Mudar esta aula") : t("Colocar aula"))}</h2>
${f.id ? "" : `<label class="auArq"><input type="file" id="auArq" accept="video/*" multiple><b>${esc(n ? (n > 1 ? tt`${n} vídeos escolhidos` : f.arquivos[0].name) : t("Escolher o vídeo"))}</b><small>${esc(n ? t("Toque para trocar") : t("Pode escolher vários de uma vez"))}</small></label>`}
${n > 1 ? `<p class="muted">${esc(t("O título de cada aula será o nome do arquivo. Depois você muda na lista abaixo."))}</p>` : `<label class="field">${esc(t("Título da aula"))}<input id="auT" maxlength="80" value="${esc(f.t)}"></label><label class="field">${esc(t("Explicação curta (opcional)"))}<textarea id="auD" maxlength="600" rows="3">${esc(f.d)}</textarea></label>`}
<div class="auRot">${esc(t("Nível"))}</div>${escolha("n", NIVEIS.map((x, i) => [i, t(x)]))}
<div class="auRot">${esc(t("Quem pode ver"))}</div>${escolha("gratis", [[false, t("Só assinantes")], [true, t("Todos, grátis")]])}
<label class="switch"><input type="checkbox" id="auAv" ${f.avisar ? "checked" : ""}><span>${esc(t("Avisar os alunos dentro do app"))}</span></label>
<button class="btn" type="button" data-au="salvar" ${dados.ligado || f.id ? "" : "disabled"}>${esc(f.id ? t("Salvar") : n > 1 ? t("Publicar aulas") : t("Publicar aula"))}</button>${f.id ? `<button class="btn ghost" type="button" data-au="cancelar">${esc(t("Cancelar"))}</button>` : ""}</div>
${NIVEIS.map((x, i) => { const l = dados.aulas.filter((a) => a.n === i); return l.length ? `<h2 class="auNivel">${esc(t(x))}</h2>` + l.map((a, k) => `<div class="auItem${a.ativa ? "" : " fora"}"><span class="auMini">${capa(a)}</span><span class="auTx"><b>${esc(a.t)}</b><small>${esc(enviandoId(a.id) ? t("Enviando…") : ESTADOS[a.estado] ? t(ESTADOS[a.estado]) : !a.ativa ? t("Fora do ar") : a.gratis ? t("Grátis para todos") : t("Só assinantes"))}</small></span><span class="auAcoes">${confirmar === a.id ? `<button type="button" class="perigo" data-ac="excluir" data-id="${a.id}">${esc(t("Excluir para sempre"))}</button><button type="button" data-ac="nao">${esc(t("Cancelar"))}</button>` : `<button type="button" data-ac="mudar" data-id="${a.id}">${esc(t("Mudar"))}</button><button type="button" data-ac="ativa" data-id="${a.id}">${esc(a.ativa ? t("Tirar do ar") : t("Pôr no ar"))}</button>${k ? `<button type="button" data-ac="subir" data-id="${a.id}">${esc(t("Subir"))}</button>` : ""}<button type="button" data-ac="pedir" data-id="${a.id}">${esc(t("Excluir"))}</button>`}</span></div>`).join("") : ""; }).join("")}`;
    clearTimeout(relogio); // enquanto houver vídeo em preparo, confere de tempos em tempos
    if (dados.aulas.some((a) => a.estado === "preparando" || (a.estado === "enviando" && !enviandoId(a.id)))) relogio = setTimeout(async () => { if (modo === "dono" && $("aulas").classList.contains("on")) { await carregar(); if (!digitando()) desenhar(); } }, 12000);
  }
  const enviandoId = (id) => fila.some((f) => f.id === id && !f.ok && !f.erro);
  const digitando = () => /^au[TD]$/.test((document.activeElement || {}).id || "") || !!confirmar;
  const lerForm = () => { if (!form) return; if ($("auT").value !== undefined) { form.t = $("auT").value; form.d = $("auD").value; } form.avisar = !!$("auAv").checked; };
  const nomeDe = (arq) => arq.name.replace(/\.[^.]+$/, "").replace(/[_\s]+/g, " ").trim().slice(0, 80) || t("Aula");
  async function salvarForm() {
    lerForm();
    if (form.id) {
      const r = await api("/api/aulas/" + form.id, { method: "PATCH", body: { t: form.t, d: form.d, n: form.n, gratis: form.gratis, avisar: form.avisar } }).catch(() => null);
      if (!r || !r.ok) return toast((r && r.d.erro) || t("Sem conexão. Tente de novo."));
      form = null; await carregar(); desenhar(); return toast(t("Aula salva."));
    }
    const arqs = form.arquivos || [];
    if (!arqs.length) return toast(t("Escolha o vídeo primeiro."));
    if (arqs.length === 1 && !form.t.trim()) { toast(t("Escreva o título da aula.")); return $("auT").focus(); }
    fila = fila.filter((f) => !f.ok && !f.erro);
    for (const arq of arqs) fila.push({ arq, t: arqs.length > 1 ? nomeDe(arq) : form.t.trim(), d: arqs.length > 1 ? "" : form.d, n: form.n, gratis: form.gratis, avisar: form.avisar, p: 0 });
    form = null; desenhar(); $("screens").scrollTop = 0; rodarFila();
  }
  async function rodarFila() { // um vídeo por vez, com a tela acesa
    if (enviando) return; enviando = true;
    let trava = null; try { trava = await navigator.wakeLock.request("screen"); } catch {}
    const pintar = () => { $("auFila").hidden = false; $("auFila").innerHTML = filaHtml(); };
    for (let f; (f = fila.find((x) => !x.ok && !x.erro)); ) {
      try {
        const r = await api("/api/aulas", { method: "POST", body: { t: f.t, d: f.d, n: f.n, gratis: f.gratis, avisar: f.avisar } });
        if (!r.ok) throw new Error(r.d.erro || "");
        f.id = r.d.aula.id; pintar();
        await enviarVideo(f.arq, r.d.envio, f.t, (p) => { f.p = p; pintar(); });
        f.ok = true;
      } catch (e) {
        f.erro = /^(envio|rede)/.test(e.message) || !e.message || e instanceof TypeError ? t("O envio falhou. Tente de novo.") : e.message;
        if (f.id) await api("/api/aulas/" + f.id, { method: "DELETE" }).catch(() => null); // não deixa aula vazia para trás
      }
      f.arq = null; pintar(); await carregar(); if (modo === "dono" && !digitando() && !(form && form.arquivos)) { if (form) lerForm(); desenhar(); }
    }
    enviando = false; try { trava && trava.release(); } catch {}
    toast(fila.some((f) => f.erro) ? t("Algum vídeo não foi enviado. Veja a lista.") : t("Vídeos enviados. Eles aparecem para os alunos quando ficarem prontos."));
  }
  addEventListener("beforeunload", (e) => { if (enviando) { e.preventDefault(); e.returnValue = ""; } });

  function desenhar() { if (modo === "dono" && dados.dono) desenharDono(); else { modo = "aluno"; desenharAluno(); } menu(); }
  $("auCorpo").addEventListener("click", async (e) => {
    const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
    if (d.aula) return abrir(d.aula);
    if (d.nivel) { const x = $("auCorpo").querySelector(".auFiltros").scrollLeft; filtro = +d.nivel; desenhar(); $("auCorpo").querySelector(".auFiltros").scrollLeft = x; return; }
    if (d.campo) { lerForm(); form[d.campo] = d.campo === "n" ? +d.val : d.val === "true"; b.parentNode.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x === b)); return; }
    if (d.au === "dono" || d.au === "aluno") { if (d.au === "aluno") lerForm(); modo = d.au; desenhar(); $("screens").scrollTop = 0; return; }
    if (d.au === "cancelar") { form = null; return desenhar(); }
    if (d.au === "salvar") { b.disabled = true; await salvarForm(); b.disabled = false; return; }
    if (d.ac) {
      if (form && !form.id) lerForm();
      const a = dados.aulas.find((x) => x.id === d.id);
      if (d.ac === "nao") { confirmar = ""; return desenhar(); }
      if (d.ac === "pedir") { if (enviandoId(d.id)) return toast(t("Espere o envio terminar.")); confirmar = d.id; return desenhar(); }
      if (d.ac === "mudar") { form = { id: a.id, t: a.t, d: a.d, n: a.n, gratis: a.gratis, avisar: a.avisar }; desenhar(); $("screens").scrollTop = 0; return; }
      b.disabled = true;
      const r = await (d.ac === "excluir" ? api("/api/aulas/" + d.id, { method: "DELETE" }) : d.ac === "subir" ? api(`/api/aulas/${d.id}/mover`, { method: "POST", body: { passo: -1 } }) : api("/api/aulas/" + d.id, { method: "PATCH", body: { ativa: !a.ativa } })).catch(() => null);
      confirmar = "";
      if (!r || !r.ok) toast((r && r.d.erro) || t("Sem conexão. Tente de novo."));
      await carregar(); desenhar();
    }
  });
  $("auCorpo").addEventListener("change", (e) => {
    if (e.target.id !== "auArq") return;
    lerForm(); form.arquivos = [...e.target.files].sort((a, b) => nomeDe(a).localeCompare(nomeDe(b), "pt", { numeric: true }));
    if (form.arquivos.length === 1 && !form.t.trim()) form.t = nomeDe(form.arquivos[0]);
    desenhar();
  });
  $("aulaTela").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.au === "fechar") fechar();
    else if (b.dataset.aula) abrir(b.dataset.aula);
    else if (b.dataset.au === "treinar") { fechar(); show("home"); if (!precisaComprar()) $("start").click(); }
  });
  addEventListener("keydown", (e) => { if (e.key === "Escape") fechar(); });
  menu();
  return { carregar, fechar, temGratis: () => dados.aulas.some((a) => a.gratis), async mostrar() { desenhar(); if (await carregar()) { if (!digitando() && !(form && (form.id || form.arquivos))) desenhar(); } else if (!dados.aulas.length) toast(t("Sem conexão. Tente de novo.")); } };
}
