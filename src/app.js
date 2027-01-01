import { t, tt, LANG, LOCALE, mudarIdioma, traduzirPagina } from "./i18n.js";
traduzirPagina();
{ const sel = document.getElementById("pLang"); if (sel) { sel.value = LANG; sel.onchange = () => mudarIdioma(sel.value); } }
import { JumpCounter, MET_PULO, kcal, comida, ritmoDe } from "./jump-counter.js";
import { nivelCorda, visivelCorda } from "./rope-shape.js";
import { gerarCartao } from "./cartao.js";
import { infoAtual, jaInstalado, instalarAgora, renderGuia } from "./instalar.js";
import { celebrate, comemorando, pararComemoracao, somMoedinha } from "./celebration.js";
import { ALTURAS, melhorAltura } from "./alturas.js";
import { BONUS, moedasDe, pintarMoeda } from "./moedas.js";
import { somCorda } from "./rope-sound.js";
import { FUNDOS, fundoValido, carregarFundo, criarFundo } from "./fundo.js";
import { seguirMaos } from "./maos.js";
import { EXERCICIOS, ContadorExercicio, ContadorMisto, EXS_MISTO, desenharProfundidade, exercicioEscolhivel, exercicioValido, nomeReps } from "./exercicios.js";
import { criarLembretes } from "./lembretes.js";
import { podeGravar, saida, prepararGravacao, iniciarGravacao, pausarGravacao, terminarGravacao, descartarGravacao } from "./gravador.js";

var NADA = new Proxy(function() {
}, { get: (t, k) => k === "style" || k === "dataset" ? {} : k === "classList" ? { add() {
}, remove() {
}, toggle() {
}, contains: () => false } : k === Symbol.toPrimitive ? () => "" : NADA, set: () => true, apply: () => NADA });
var $ = (id) => document.getElementById(id) || NADA;
var VERSAO = 50;
var TEMAS = {
  noite: { nome: "Noite", bg: "#000000", c1: "#2bd4e0", c2: "#ff7a2f" },
  azul: { nome: "Azul Ronald", bg: "#0a1424", c1: "#3cc8d6", c2: "#f08a3c" },
  brasa: { nome: "Brasa", bg: "#0d0d0d", c1: "#ff6a1a", c2: "#f2c230" }
};
var TEMA = { id: "noite", c1: "#2bd4e0", c2: "#ff7a2f", c1a: "rgba(43,212,224,.45)" };
function aplicarTema(id) {
  if (!TEMAS[id]) id = "noite";
  const t2 = TEMAS[id], n = parseInt(t2.c1.slice(1), 16);
  TEMA = { id, c1: t2.c1, c2: t2.c2, c1a: `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},.45)` };
  document.documentElement.dataset.tema = id;
  const m = document.querySelector('meta[name="theme-color"]');
  if (m) m.content = t2.bg;
  try { localStorage.setItem("rj.tema", id); } catch {}
  document.querySelectorAll("#temas [data-tema]").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.tema === id)));
}
(() => {
  let id = "noite";
  try { id = localStorage.getItem("rj.tema") || "noite"; } catch {}
  aplicarTema(id);
  document.querySelectorAll("#temas [data-tema]").forEach((b) => b.addEventListener("click", () => aplicarTema(b.dataset.tema)));
})();
var MEU_BUILD = (() => {
  try {
    return new URL(import.meta.url).searchParams.get("v") || "";
  } catch {
    return "";
  }
})();
(async () => {
  const meta = Number(document.querySelector('meta[name="rj-versao"]')?.content || 0);
  try {
    if (meta === VERSAO) {
      sessionStorage.removeItem("rj.recarregou");
      return;
    }
    if (sessionStorage.getItem("rj.recarregou")) return;
    sessionStorage.setItem("rj.recarregou", "1");
  } catch {
  }
  try {
    for (const r of await navigator.serviceWorker?.getRegistrations?.() || []) await r.unregister();
  } catch {
  }
  try {
    for (const k of await caches.keys()) await caches.delete(k);
  } catch {
  }
  location.reload();
})();
var store = {
  get: (k, d) => {
    try {
      return JSON.parse(localStorage.getItem(k)) ?? d;
    } catch {
      return d;
    }
  },
  set: (k, v) => {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch {
    }
  }
};
var PAISES = { BR: "Brasil", PT: "Portugal", US: t("Estados Unidos"), AR: "Argentina", UY: "Uruguai", PY: "Paraguai", CL: "Chile", CO: t("Col\xF4mbia"), MX: t("M\xE9xico"), ES: "Espanha", IT: t("It\xE1lia"), FR: t("Fran\xE7a"), DE: "Alemanha", GB: t("Reino Unido"), JP: t("Jap\xE3o"), AO: "Angola", MZ: t("Mo\xE7ambique") };
var flag = (c) => c && c.length === 2 ? String.fromCodePoint(...[...c.toUpperCase()].map((x) => 127397 + x.charCodeAt(0))) : "";
var pad = (n) => String(n).padStart(2, "0");
var mmss = (s) => `${pad(Math.floor(s / 60))}:${pad(Math.floor(s % 60))}`;
var num = (n, d = 0) => n.toLocaleString(LOCALE, { minimumFractionDigits: d, maximumFractionDigits: d });
var dayKey = (d) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
};
var profile = Object.assign({ name: "", kg: 70, country: "BR", sound: true, rank: true, rope: true, ropeSound: true, premios: 0, metaDia: 300, boas: 0, dicas: 0, gravar: false, fundo: "", goal: "free", sens: "normal", ex: "corda", metasEx: {}, dicasEx: {} }, store.get("rj.profile", {}));
var saveProfile = () => store.set("rj.profile", profile);
saveProfile();
var history = store.get("rj.hist", []);
var pending = store.get("rj.pending", []);
var API = window.RJ_API_BASE || "";
var token = store.get("rj.token", "");
var user = store.get("rj.user", null);
async function api(path, opts = {}) {
  const r = await fetch(API + path, { method: opts.method || "GET", headers: { "Content-Type": "application/json", ...token ? { Authorization: "Bearer " + token } : {} }, body: opts.body ? JSON.stringify(opts.body) : void 0 });
  let d = {};
  try {
    d = await r.json();
  } catch {
  }
  if (d && typeof d.erro === "string") d.erro = t(d.erro);
  if (r.status === 401 && token && !/^\/api\/(login|register|account)/.test(path)) {
    sairLocal();
  }
  return { ok: r.ok, status: r.status, d };
}
function sairLocal() {
  token = "";
  user = null;
  profile.name = "";
  profile.kg = 70;
  saveProfile();
  history = [];
  pending = [];
  ["rj.token", "rj.user", "rj.hist", "rj.pending", "rj.guest", "rj.altura", "rj.moedas"].forEach((k) => {
    try {
      localStorage.removeItem(k);
    } catch {
    }
  });
  endWorkout(true);
  $("result").hidden = true;
  irParaEntrar();
}
function toast(t) {
  const el = $("toast");
  el.textContent = t;
  el.classList.add("on");
  clearTimeout(toast.t);
  toast.t = setTimeout(() => el.classList.remove("on"), 2800);
}
function show(id) {
  document.querySelectorAll(".screen").forEach((s) => s.classList.toggle("on", s.id === id));
  document.querySelectorAll("#nav button").forEach((b) => b.classList.toggle("on", b.dataset.s === id));
  $("screens").scrollTop = 0;
  if (id === "home") renderHome();
  if (id === "history") renderHistory();
  if (id === "rank") loadRank();
}
document.querySelectorAll("#nav button").forEach((b) => b.addEventListener("click", () => show(b.dataset.s)));
// ---- exercício escolhido: "corda" (saltos) ou um de EXERCICIOS
var exAtual = () => exercicioEscolhivel(profile.ex) ? profile.ex : "";
var metaAtual = () => exAtual() ? (profile.metasEx || {})[exAtual()] || "free" : profile.goal;
function definirMeta(id) {
  if (exAtual()) profile.metasEx = { ...profile.metasEx, [exAtual()]: id };
  else profile.goal = id;
  saveProfile();
  renderGoals();
}
var kcalDe = (secs, kg, ex) => kcal(secs, kg) * (ex ? EXERCICIOS[ex].met / MET_PULO : 1);
var kcalPartes = (partes) => partes.reduce((a, x) => a + kcalDe(x.secs, profile.kg, x.ex), 0);
var textoPartes = (partes) => partes.map((x) => `${num(x.n)} ${x.ex ? nomeReps(x.ex, x.n) : x.n === 1 ? t("salto") : t("saltos")}`).join(" \xB7 ");
// "11 saltos, 3 agachamentos e 2 flexões"
var frasePartes = (partes) => {
  const l = partes.map((x) => textoPartes([x]));
  return l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + t(" e ") + l[l.length - 1];
};
var unidade = (n, ex) => ex ? nomeReps(ex, n) : t("saltos");
function renderExercicio() {
  const ex = exAtual();
  document.querySelectorAll("#exs [data-ex]").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.ex === (ex || "corda"))));
  $("dicaPos").textContent = t(ex ? EXERCICIOS[ex].onde : DICA_CORDA);
  $("ropeLbl").hidden = !!ex && ex !== "misto";
  $("metaJ").placeholder = t(ex ? "Outra meta de repetições (ex.: 25)" : "Outra meta de saltos (ex.: 750)");
  $("metaJ").min = ex ? 1 : 10;
  $("metaJ").max = ex ? 1e3 : 5e3;
  renderGoals();
}
var DICA_CORDA = "Apoie o celular em p\xE9 no ch\xE3o com a c\xE2mera frontal. Pode ficar a cerca de 1 metro, com cabe\xE7a e ombros na tela, ou mais longe, com o corpo inteiro.";
document.querySelectorAll("#exs [data-ex]").forEach((b) => b.addEventListener("click", () => {
  profile.ex = b.dataset.ex;
  saveProfile();
  renderExercicio();
}));
var GRUPOS_EX = [
  ["Tempo", [["free", "Livre"], ["t30", t("30 s")], ["t60", t("1 min")], ["t180", t("3 min")]]],
  ["Repeti\xE7\xF5es", [["rlivre", "Livre"], ["j10", "10"], ["j15", "15"], ["j20", "20"], ["j30", "30"], ["j50", "50"]]]
];
var GRUPOS = [
  ["Tempo", [["free", "Livre"], ["t60", t("1 min")], ["t180", t("3 min")], ["t300", t("5 min")], ["t600", t("10 min")]]],
  ["Saltos", [["j100", "100"], ["j200", "200"], ["j300", "300"], ["j500", "500"], ["j1000", "1.000"]]],
  ["Calorias", [["k50", t("50 kcal")], ["k100", t("100 kcal")]]]
];
function renderGoals() {
  const box = $("goals"), meta = metaAtual();
  box.innerHTML = "";
  for (const [nome, itens] of exAtual() ? GRUPOS_EX : GRUPOS) {
    const lista = [...itens];
    if (nome !== "Tempo" && nome !== "Calorias" && /^j\d+$/.test(meta) && !itens.some((i) => i[0] === meta)) lista.push([meta, num(+meta.slice(1))]);
    const g = document.createElement("div");
    g.className = "grp";
    const l = document.createElement("span");
    l.className = "glabel";
    l.textContent = t(nome);
    g.appendChild(l);
    const row = document.createElement("div");
    row.className = "chips";
    for (const [id, label] of lista) {
      const b = document.createElement("button");
      b.className = "chip";
      b.type = "button";
      b.textContent = t(label);
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", String(meta === id));
      b.onclick = () => definirMeta(id);
      row.appendChild(b);
    }
    g.appendChild(row);
    box.appendChild(g);
  }
}
$("metaJok").addEventListener("click", () => {
  const n = Math.floor(+String($("metaJ").value).replace(",", "."));
  const ex = exAtual();
  if (ex ? !(n >= 1 && n <= 1e3) : !(n >= 10 && n <= 5e3)) return toast(ex ? t("Digite uma meta entre 1 e 1.000 repeti\xE7\xF5es.") : t("Digite uma meta entre 10 e 5.000 saltos."));
  $("metaJ").value = "";
  definirMeta("j" + n);
  toast(tt`Meta definida: ${num(n)} ${unidade(n, ex)}.`);
});
var goalOf = (id) => id[0] === "t" ? { type: "time", v: +id.slice(1) } : id[0] === "k" ? { type: "kcal", v: +id.slice(1) } : id[0] === "j" ? { type: "jumps", v: +id.slice(1) } : { type: "free", v: 0 };
function renderHome() {
  const today = dayKey(Date.now());
  const days = [...Array(7)].map((_, i) => {
    const d2 = /* @__PURE__ */ new Date();
    d2.setDate(d2.getDate() - (6 - i));
    return d2;
  });
  const per = {}, ativo = {}, exHoje = {};
  let tj = 0, tk = 0;
  for (const h of history) {
    const k = dayKey(h.t);
    per[k] = (per[k] || 0) + h.jumps;
    ativo[k] = true;
    if (k === today) {
      if (exercicioValido(h.ex)) exHoje[h.ex] = (exHoje[h.ex] || 0) + h.reps;
      tj += h.jumps;
      tk += h.kcal;
    }
  }
  const nm = String(profile.name || "").trim().split(/\s+/)[0];
  $("hOla").textContent = nm ? tt`Ol\xE1, ${nm}` : "Ronald Jump";
  $("hData").textContent = (/* @__PURE__ */ new Date()).toLocaleDateString(LOCALE, { weekday: "long", day: "numeric", month: "long" });
  $("sToday").textContent = num(tj);
  $("sKcal").textContent = num(tk);
  let streak = 0, d = /* @__PURE__ */ new Date();
  if (!ativo[dayKey(d)]) d.setDate(d.getDate() - 1);
  while (ativo[dayKey(d)]) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  $("sStreak").textContent = streak;
  lembretes.convite(history.length);
  const feitos = Object.entries(exHoje);
  $("exHoje").hidden = !feitos.length;
  $("exHoje").textContent = feitos.length ? t("Hoje: ") + feitos.map(([ex, n]) => `${num(n)} ${nomeReps(ex, n)}`).join(" \xB7 ") : "";
  const meta = profile.metaDia || 300, pct = Math.min(1, tj / meta);
  $("anelProg").style.strokeDashoffset = String(314 * (1 - pct));
  $("anel").classList.toggle("ok", pct >= 1);
  $("anelN").textContent = num(tj);
  $("anelM").textContent = pct >= 1 ? tt`meta de ${num(meta)} batida! \u{1F389}` : tt`de ${num(meta)} saltos hoje`;
  $("chama").textContent = streak ? `\u{1F525} ${streak} ${streak === 1 ? "dia seguido" : "dias seguidos"}` : t("Comece sua sequ\xEAncia hoje");
  const semana = days.reduce((a, x) => a + (per[dayKey(x)] || 0), 0);
  $("sSemana").textContent = num(semana);
  $("barsTot").textContent = tt`${num(semana)} saltos`;
  const max = Math.max(1, ...days.map((x) => per[dayKey(x)] || 0));
  $("bars").innerHTML = days.map((x) => {
    const v = per[dayKey(x)] || 0;
    return `<div class="${dayKey(x) === today ? "today" : ""}" title="${num(v)} ${t("saltos")}"><i class="${v ? "has" : ""}" style="height:${Math.max(3, v / max * 82)}px"></i>${(LANG === "en" ? "SMTWTFS" : "DSTQQSS")[x.getDay()]}</div>`;
  }).join("");
}
function rotuloHist(h) {
  if (!h.ex) return t("saltos");
  if (!exercicioValido(h.ex)) return "";
  return nomeReps(h.ex, h.reps) + (h.carga ? ` \xB7 ${num(h.carga, h.carga % 1 ? 1 : 0)} kg` : "");
}
function renderHistory() {
  const tot = history.reduce((a, h) => a + h.jumps, 0);
  $("histTotal").textContent = history.length ? tt`${num(history.length)} treinos, ${num(tot)} saltos no total.` : t("Seus treinos aparecem aqui depois do primeiro salto.");
  $("histList").innerHTML = history.slice(0, 100).map((h) => {
    const d = new Date(h.t);
    return `<li><div>${d.toLocaleDateString(LOCALE, { weekday: "short", day: "2-digit", month: "short" })}, ${pad(d.getHours())}:${pad(d.getMinutes())}<small>${mmss(h.secs)} \xB7 ${num(h.kcal, 1)} kcal</small></div><b>${num(h.ex ? h.reps : h.jumps)}<small>${esc(rotuloHist(h))}</small></b></li>`;
  }).join("");
}
var rankPeriod = "week";
document.querySelectorAll(".tab").forEach((t) => t.addEventListener("click", () => {
  rankPeriod = t.dataset.p;
  document.querySelectorAll(".tab").forEach((x) => x.classList.toggle("on", x === t));
  loadRank();
}));
var esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
function avatarHtml(nome, src) {
  return src ? `<img src="${src}" alt="">` : `<span>${esc(String(nome || "?").trim().charAt(0).toUpperCase() || "?")}</span>`;
}
async function loadRank() {
  $("rankMsg").textContent = t("Carregando\u2026");
  try {
    const r = await fetch(API + "/api/ranking?period=" + rankPeriod);
    if (!r.ok) throw 0;
    const d = await r.json();
    $("rankMsg").textContent = d.users.length ? "" : t("Ningu\xE9m no ranking ainda. Fa\xE7a um treino e seja o primeiro.");
    $("rankUsers").innerHTML = d.users.map((u) => `<li class="${(u.r && user && user.pid ? u.r === user.pid : u.name === profile.name && u.country === profile.country) ? "me" : ""}"><i class="avatar">${avatarHtml(u.name, u.pid ? API + "/api/foto/" + u.pid + "?v=" + (u.fv || 0) : "")}</i><span>${flag(u.country)} ${esc(u.name)}</span><b>${num(u.jumps)}</b></li>`).join("");
    $("rankCountries").innerHTML = d.countries.map((c) => `<li><span>${flag(c.country)} ${esc(t(PAISES[c.country]) || c.country)}</span><b>${num(c.jumps)}</b></li>`).join("");
  } catch {
    $("rankMsg").textContent = t("Sem conex\xE3o com o ranking. Confira a internet e abra a aba de novo.");
  }
}
function renderProfile() {
  $("pName").value = profile.name;
  $("pKg").value = profile.kg;
  $("pSound").checked = profile.sound;
  $("pSens").value = profile.sens;
  $("pRank").checked = profile.rank;
  $("ropeToggle").checked = profile.rope;
  $("pRope").checked = profile.ropeSound;
  $("pCountry").innerHTML = Object.entries(PAISES).map(([c, n]) => `<option value="${c}">${flag(c)} ${t(n)}</option>`).join("");
  $("pCountry").value = profile.country;
  $("pMetaDia").value = profile.metaDia || 300;
  $("pPremios").textContent = tt`\u{1F3C5} Pr\xEAmios conquistados: ${num(profile.premios || 0)}`;
  renderAlturas();
}
// Coleção do Perfil: conta o melhor treino, inclusive os feitos antes de as alturas existirem.
function renderAlturas() {
  const melhor = Math.max(store.get("rj.altura", 0) || 0, ...history.map((h) => h.jumps || 0));
  $("altTotal").textContent = tt`${ALTURAS.filter((a) => a.n <= melhor).length} de ${ALTURAS.length}`;
  $("altLista").innerHTML = ALTURAS.map((a) => `<li class="${a.n <= melhor ? "" : "falta"}"><canvas width="240" height="240" aria-hidden="true"></canvas><b>${tt`${num(a.n)} saltos`}</b><small>${t(a.nome)}, +${BONUS[a.n]}</small></li>`).join("");
  $("altLista").querySelectorAll("canvas").forEach((c, i) => pintarMoeda(c, ALTURAS[i]));
  renderMoedas();
}
// Saldo de moedas. Com conta, vale o total do servidor (todos os treinos); sem conta, o que está neste celular.
function saldoMoedas() {
  const s = store.get("rj.moedas", null);
  return Number.isFinite(s) ? s : history.reduce((a, h) => a + moedasDe(h.jumps), 0);
}
function renderMoedas() {
  const n = num(saldoMoedas());
  $("hMoedas").textContent = n;
  $("pMoedas").textContent = n;
}
document.querySelectorAll(".moedaIc").forEach((c) => pintarMoeda(c));
async function salvarConta() {
  saveProfile();
  if (!token) return;
  const r = await api("/api/me", { method: "PATCH", body: { name: profile.name, country: profile.country, ...user && user.pesoOk === false ? {} : { kg: profile.kg } } }).catch(() => null);
  if (r && r.ok) {
    user = r.d.user;
    store.set("rj.user", user);
  } else if (r && r.d.erro) toast(r.d.erro);
}
$("pName").addEventListener("change", (e) => {
  profile.name = e.target.value.replace(/[<>&"'`]/g, "").trim().slice(0, 20) || profile.name;
  e.target.value = profile.name;
  salvarConta();
});
$("pKg").addEventListener("change", (e) => {
  const v = +String(e.target.value).replace(",", ".");
  profile.kg = v >= 30 && v <= 250 ? v : profile.kg;
  e.target.value = profile.kg;
  salvarConta();
});
$("pCountry").addEventListener("change", (e) => {
  profile.country = e.target.value;
  salvarConta();
});
$("pMetaDia").addEventListener("change", (e) => {
  const n = Math.floor(+e.target.value);
  profile.metaDia = n >= 50 && n <= 5e3 ? n : profile.metaDia || 300;
  e.target.value = profile.metaDia;
  saveProfile();
  renderHome();
});
$("pSens").addEventListener("change", (e) => {
  profile.sens = e.target.value;
  saveProfile();
});
$("pSound").addEventListener("change", (e) => {
  profile.sound = e.target.checked;
  saveProfile();
});
// Escolhas da LGPD (peso e ranking): o servidor registra a data; se não der para salvar, a chave volta.
async function mudarPreferencia(local, campo, chave) {
  const quer = chave.checked;
  const r = await api("/api/me", { method: "PATCH", body: { [campo]: quer, ...campo === "peso" && quer ? { kg: profile.kg } : {} } }).catch(() => null);
  if (!r || !r.ok) {
    chave.checked = !quer;
    return toast(r && r.d.erro || t("Sem conex\xE3o. Tente de novo."));
  }
  aplicarUsuario(r.d.user);
  if (local === "rank") toast(quer ? t("Voc\xEA aparece no ranking mundial.") : t("Pronto. Voc\xEA saiu do ranking."));
  else toast(quer ? t("Peso guardado na sua conta.") : t("Peso apagado da conta. Ele fica s\xF3 neste celular."));
}
$("pPeso").addEventListener("change", (e) => mudarPreferencia("peso", "peso", e.target));
$("pRank").addEventListener("change", (e) => {
  mudarPreferencia("rank", "ranking", e.target);
});
$("ropeToggle").addEventListener("change", (e) => {
  profile.rope = e.target.checked;
  saveProfile();
});
// ---- fundo do treino: "" (a imagem da câmera como ela é) ou um de FUNDOS
function renderFundo() {
  const atual = fundoValido(profile.fundo) ? profile.fundo : "";
  document.querySelectorAll("#fundos [data-fundo]").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.fundo === atual)));
  carregarFundo(atual);
}
for (const [id, f] of Object.entries(FUNDOS)) {
  const b = document.createElement("button"), i = document.createElement("img");
  b.type = "button";
  b.setAttribute("role", "radio");
  b.dataset.fundo = id;
  i.loading = "lazy";
  i.src = f.mini;
  i.alt = "";
  b.append(i, t(f.nome));
  $("fundos-" + f.grupo).append(b);
}
document.querySelectorAll("#fundos [data-fundo]").forEach((b) => b.addEventListener("click", () => {
  profile.fundo = b.dataset.fundo;
  saveProfile();
  renderFundo();
}));
renderFundo();
function mostrarGravar() {
  const pode = podeGravar();
  $("gravarLbl").hidden = !pode;
  $("gravarToggle").checked = pode && profile.gravar;
  $("gravarDica").hidden = !(pode && profile.gravar);
}
$("gravarToggle").addEventListener("change", (e) => {
  profile.gravar = e.target.checked;
  saveProfile();
  mostrarGravar();
});
mostrarGravar();
$("pRope").addEventListener("change", (e) => {
  profile.ropeSound = e.target.checked;
  saveProfile();
  if (e.target.checked) {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      actx.resume && actx.resume();
      somCorda(actx, 500);
    } catch {
    }
  }
});
var minhaFotoUrl = "";
function pintaAvatar(el, nome, src) {
  el.innerHTML = avatarHtml(nome, src);
}
function atualizarAvatares() {
  pintaAvatar($("pFotoImg"), profile.name, minhaFotoUrl);
  pintaAvatar($("hAvatar"), profile.name, minhaFotoUrl);
  $("pFotoRem").hidden = !minhaFotoUrl;
  $("pFotoRankLbl").hidden = !minhaFotoUrl;
  $("pFotoRank").checked = !!(user && user.fotoRanking);
  $("pFotoBtn").textContent = minhaFotoUrl ? t("Trocar foto") : t("Escolher foto");
}
async function carregarMinhaFoto() {
  if (minhaFotoUrl) {
    try {
      URL.revokeObjectURL(minhaFotoUrl);
    } catch {
    }
    minhaFotoUrl = "";
  }
  if (token && user && user.foto) {
    try {
      const r = await fetch(API + "/api/foto", { headers: { Authorization: "Bearer " + token } });
      if (r.ok) minhaFotoUrl = URL.createObjectURL(await r.blob());
    } catch {
    }
  }
  atualizarAvatares();
}
async function fotoParaJpeg(arquivo) {
  const img = window.createImageBitmap ? await createImageBitmap(arquivo) : await new Promise((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = no;
    i.src = URL.createObjectURL(arquivo);
  });
  const w = img.width || img.naturalWidth, h = img.height || img.naturalHeight, lado = Math.min(w, h);
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  c.getContext("2d").drawImage(img, (w - lado) / 2, (h - lado) / 2, lado, lado, 0, 0, 256, 256);
  for (const q of [0.85, 0.75, 0.65, 0.5, 0.4]) {
    const url = c.toDataURL("image/jpeg", q);
    if (url.length * 0.75 < 9e4) return url;
  }
  throw new Error("grande");
}
$("pFotoBtn").addEventListener("click", () => $("pFotoInput").click());
$("pFotoInput").addEventListener("change", async (e) => {
  const arq = e.target.files && e.target.files[0];
  e.target.value = "";
  if (!arq) return;
  if (!/^image\//.test(arq.type)) return toast(t("Escolha uma imagem."));
  try {
    const foto = await fotoParaJpeg(arq);
    const r = await api("/api/foto", { method: "PUT", body: { foto } });
    if (!r.ok) return toast(r.d.erro || t("N\xE3o foi poss\xEDvel salvar a foto."));
    user = r.d.user;
    store.set("rj.user", user);
    await carregarMinhaFoto();
    toast(t("Foto atualizada."));
  } catch {
    toast(t("N\xE3o consegui usar essa foto. Tente outra."));
  }
});
$("pFotoRem").addEventListener("click", async () => {
  const r = await api("/api/foto", { method: "DELETE" }).catch(() => null);
  if (r && r.ok) {
    user = r.d.user;
    store.set("rj.user", user);
    await carregarMinhaFoto();
    toast(t("Foto removida."));
  } else toast(t("N\xE3o foi poss\xEDvel remover agora."));
});
$("pFotoRank").addEventListener("change", async (e) => {
  const r = await api("/api/me", { method: "PATCH", body: { fotoRanking: e.target.checked } }).catch(() => null);
  if (r && r.ok) {
    user = r.d.user;
    store.set("rj.user", user);
  } else {
    e.target.checked = !e.target.checked;
    toast(t("N\xE3o foi poss\xEDvel salvar agora."));
  }
});
var deferred = null;
addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferred = e;
  $("install").hidden = false;
});
$("install").addEventListener("click", async () => {
  if (!deferred) return;
  deferred.prompt();
  await deferred.userChoice;
  deferred = null;
  $("install").hidden = true;
});
if (/iphone|ipad/i.test(navigator.userAgent) && !navigator.standalone) $("iosHint").hidden = false;
var actx = null;
function beep(freq, ms, vol = 0.12) {
  if (!profile.sound || !actx) return;
  const o = actx.createOscillator(), g = actx.createGain();
  o.frequency.value = freq;
  g.gain.value = vol;
  o.connect(g);
  g.connect(saida(actx));
  o.start();
  g.gain.exponentialRampToValueAtTime(1e-4, actx.currentTime + ms / 1e3);
  o.stop(actx.currentTime + ms / 1e3 + 0.02);
}
var buzz = (ms) => {
  if (profile.sound && navigator.vibrate) navigator.vibrate(ms);
};
var landmarker = null;
var comRecorte = false;
// liga o recorte da pessoa só quando o treino usa fundo: sem ele o detector fica mais leve
async function ligarRecorte(lmk, sim) {
  if (comRecorte === sim) return;
  await lmk.setOptions({ outputSegmentationMasks: sim });
  comRecorte = sim;
}
var loading = null;
// Arquivos do detector (~9 MB na 1ª vez; depois ficam guardados no celular). Baixam assim que o app abre.
var MODELO = "/model/pose_landmarker_lite.task";
var MODELO_GOOGLE = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task";
var arquivos = null;
function baixarDetector() {
  if (arquivos) return arquivos;
  const pegar = async (url) => {
    const r = await fetch(url), b = r.ok ? new Uint8Array(await r.arrayBuffer()) : null;
    if (!b || b.length < 1e6) throw new Error("modelo");
    return b;
  };
  const p = arquivos = Promise.all([
    import("/vendor/mediapipe/vision_bundle.mjs").then(async (m) => ({ PoseLandmarker: m.PoseLandmarker, fileset: await m.FilesetResolver.forVisionTasks("/vendor/mediapipe/wasm") })),
    pegar(MODELO).catch(() => pegar(MODELO_GOOGLE))
  ]).then(([m, modelo]) => ({ ...m, modelo }));
  p.catch(() => { arquivos = null; });
  return p;
}
var delegateAtual = "";
var soCPU = (() => {
  try {
    return localStorage.getItem("rj.cpu") === "1";
  } catch {
    return false;
  }
})();
async function loadModel(onStatus) {
  if (landmarker) return landmarker;
  if (loading) return loading;
  loading = (async () => {
    onStatus(t("Carregando o detector de movimento\u2026"));
    const { PoseLandmarker, fileset, modelo } = await baixarDetector();
    const recorte = fundoValido(profile.fundo);
    const opts = (d) => ({ baseOptions: { modelAssetBuffer: modelo.slice(), delegate: d }, runningMode: "VIDEO", numPoses: 1, minPoseDetectionConfidence: 0.4, minPosePresenceConfidence: 0.4, minTrackingConfidence: 0.5, outputSegmentationMasks: recorte });
    if (!soCPU) {
      try {
        landmarker = await PoseLandmarker.createFromOptions(fileset, opts("GPU"));
        delegateAtual = "GPU";
      } catch {
      }
    }
    if (!landmarker) {
      landmarker = await PoseLandmarker.createFromOptions(fileset, opts("CPU"));
      delegateAtual = "CPU";
    }
    comRecorte = recorte;
    arquivos = null; // libera a memória do modelo; se precisar de novo, vem do cache
    aquecer(landmarker);
    return landmarker;
  })();
  try {
    return await loading;
  } finally {
    loading = null;
  }
}
// A 1ª detecção é a mais lenta (o celular prepara a placa de vídeo): faz uma em branco antes de o treino precisar.
function aquecer(lmk) {
  try {
    const c = document.createElement("canvas");
    c.width = 640;
    c.height = 480;
    c.getContext("2d").fillRect(0, 0, 640, 480);
    const r = lmk.detectForVideo(c, performance.now());
    (r.segmentationMasks || []).forEach((m) => m.close());
  } catch {
  }
}
setTimeout(() => baixarDetector().catch(() => {
}), 0);
setTimeout(() => loadModel(() => {
}).catch(() => {
}), 800);
function trocarParaCPU() {
  soCPU = true;
  try {
    localStorage.setItem("rj.cpu", "1");
  } catch {
  }
  try {
    landmarker && landmarker.close && landmarker.close();
  } catch {
  }
  landmarker = null;
  comRecorte = false;
  return loadModel(() => {
  });
}
var CORPO = { min: 0.55, max: 0.92, ombrosMin: 0.07, ombrosMax: 0.42, ombrosRun: 0.05 };
var VIS_POS = 0.4;
var VIS_RUN = 0.25;
var FOLGA_MS = 3e3;
var MANTER_POSE_MS = 800;
var POSICAO_MS = 600;
var TOLERA_FALHA_MS = 400;
// Reiniciar o rastreio refaz o detector inteiro e para a imagem por um instante: só quando a pessoa some de verdade,
// e cada vez mais espaçado enquanto ela não volta.
var REINICIAR_MS = 2500;
var dicaAberta = false;
var estadoAtual = "";
function estado(tipo) {
  if (tipo === estadoAtual) return;
  estadoAtual = tipo;
  const el = $("estado"), b = $("borda");
  if (tipo === "oculto") {
    el.hidden = true;
    b.className = "";
    $("sinalDot").className = "dot";
    return;
  }
  const cfg = {
    pronto: ["ok", "\u25B6", t("PODE COME\xC7AR"), ""],
    start: ["ok", "\u25B6", "START!", ""],
    contando: ["ok", "\u25CF", "CONTANDO", "compacto"],
    fora: ["ruim", "\u2715", t("FORA DA POSI\xC7\xC3O"), ""],
    foraRun: ["ruim", "\u2715", t("FORA DA \xC1REA \xB7 N\xC3O EST\xC1 CONTANDO"), "longo"]
  }[tipo];
  b.className = cfg[0];
  $("sinalDot").className = "dot " + (cfg[0] === "ok" ? "v" : "r");
  el.hidden = false;
  el.className = "estado " + cfg[0] + (cfg[3] ? " " + cfg[3] : "");
  el.querySelector("i").textContent = cfg[1];
  el.querySelector("b").textContent = cfg[2];
}
var foraCueT = 0;
function cueArea(tipo) {
  const agora = performance.now();
  if (tipo === "fora") {
    if (agora - foraCueT < 800) return false;
    foraCueT = agora;
    if (profile.sound) {
      beep(220, 150, 0.16);
      setTimeout(() => beep(170, 220, 0.16), 190);
      buzz([90, 60, 90]);
    }
    return true;
  }
  if (profile.sound) beep(880, 90, 0.1);
  return true;
}
var W = { running: false, raf: 0, stream: null, lock: null, sess: 0, soltarT: 0 };
var DPR_CAM = () => Math.min(devicePixelRatio || 1, 1.5);
var cameraViva = () => !!W.stream && W.stream.getVideoTracks().some((t) => t.readyState === "live");
function pararCamera() {
  clearTimeout(W.soltarT);
  if (W.stream) W.stream.getTracks().forEach((t) => t.stop());
  W.stream = null;
  video.srcObject = null;
}
var esperar = (ms) => new Promise((ok) => setTimeout(ok, ms));
async function temImagem(ms) {
  const fim = performance.now() + ms;
  while (performance.now() < fim) {
    if (video.readyState >= 2 && video.videoWidth > 0) return true;
    await esperar(30);
  }
  return false;
}
async function abrirCamera(sess, tentativas = 2) {
  clearTimeout(W.soltarT);
  for (let i = 0; i < tentativas; i++) {
    if (!cameraViva()) {
      pararCamera();
      if (i > 0) await esperar(400);
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
      if (sess !== W.sess) {
        s.getTracks().forEach((t) => t.stop());
        return false;
      }
      W.stream = s;
    }
    if (video.srcObject !== W.stream) video.srcObject = W.stream;
    await Promise.race([video.play().catch(() => {
    }), esperar(4e3)]);
    if (sess !== W.sess) return false;
    if (await temImagem(3500)) return true;
    if (sess !== W.sess) return false;
    pararCamera();
  }
  throw Object.assign(new Error(t("sem imagem")), { name: "SemImagem" });
}
var video = document.createElement("video");
video.playsInline = true;
video.muted = true;
video.setAttribute("playsinline", "");
video.style.cssText = "position:fixed;left:0;top:0;width:2px;height:2px;opacity:0;pointer-events:none";
document.body.appendChild(video);
var cv = $("cv");
var ctx = cv.getContext("2d");
var L = { nose: 0, ls: 11, rs: 12, lw: 15, rw: 16, lh: 23, rh: 24, lk: 25, rk: 26, la: 27, ra: 28 };
function fit() {
  const dpr = DPR_CAM(), w = innerWidth, h = innerHeight;
  cv.width = w * dpr;
  cv.height = h * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return [w, h];
}
var vis = (lm, i) => lm[i] ? lm[i].visibility ?? 1 : 0;
function mostrarBolsa(n) {
  const el = $("bolsaN");
  if (el.textContent === String(n)) return;
  el.textContent = n;
  el.parentNode.classList.remove("pop");
  void el.offsetWidth;
  el.parentNode.classList.add("pop");
}
// Contagem na lateral da tela: um número só, ou os quatro do "Tudo junto" (o do momento fica colorido).
var exsDoPlacar = (ex) => ex === "misto" ? EXS_MISTO : [ex];
var nomeNoPlacar = (ex) => ex ? t(EXERCICIOS[ex].varios) : t("saltos");
function montarPlacar(ex) {
  const p = $("placar");
  p.classList.toggle("tres", ex === "misto");
  p.innerHTML = exsDoPlacar(ex).map((e) => `<div class="cont" data-ex="${e}"><div class="count">0</div><div class="hUn">${esc(nomeNoPlacar(e))}</div></div>`).join("");
}
function mostrarContagem(n, ex) {
  const caixa = $("placar").querySelector(`[data-ex="${ex}"]`), el = caixa.firstChild;
  for (const c of $("placar").children) c.classList.toggle("atual", c === caixa);
  el.dataset.digitos = String(n).length;
  el.textContent = n;
  el.classList.remove("pop");
  void el.offsetWidth;
  el.classList.add("pop");
}
// Mostra a câmera assim que ela abre, enquanto o detector ainda carrega. Para sozinha quando o treino assume a tela.
function mostrarCamera(sess) {
  const passo = () => {
    if (sess !== W.sess || W.running) return;
    requestAnimationFrame(passo);
    const vw = video.videoWidth, vh = video.videoHeight;
    if (!vw) return;
    const cw = innerWidth, ch = innerHeight, sc = Math.max(cw / vw, ch / vh);
    if (cv.width !== Math.round(cw * DPR_CAM()) || cv.height !== Math.round(ch * DPR_CAM())) fit();
    ctx.save();
    ctx.translate(cw, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, (cw - vw * sc) / 2, (ch - vh * sc) / 2, vw * sc, vh * sc);
    ctx.fillStyle = "rgba(0,0,0,.28)";
    ctx.fillRect(0, 0, cw, ch);
    ctx.restore();
  };
  passo();
}
async function startWorkout() {
  if (precisaComprar()) return mostrarPaywall();
  if (!$("workout").hidden) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    actx.resume && actx.resume();
  } catch {
  }
  if (profile.gravar) prepararGravacao(actx);
  fit(); // apaga a imagem do treino anterior
  $("workout").hidden = false;
  $("stop").hidden = true;
  $("hFood").textContent = t("Continue pulando\u2026");
  $("hKcalBig").textContent = "0";
  $("hTime").textContent = "00:00";
  $("hKcal").textContent = "0,0";
  const ex = W.ex = exAtual();
  $("bolsa").hidden = !!ex && ex !== "misto";
  W.partes = null;
  $("bolsaN").textContent = "0";
  montarPlacar(ex);
  const goal = goalOf(metaAtual());
  $("goalbar").hidden = goal.type === "free";
  $("goalfill").style.width = "0";
  const msg = (t) => $("hMsg").textContent = t;
  const sess = ++W.sess;
  const modelo = loadModel(() => {
  });
  modelo.catch(() => {
  });
  try {
    msg(t("Abrindo a c\xE2mera\u2026"));
    if (!await abrirCamera(sess)) return;
    mostrarCamera(sess);
    if (ex) {
      if (!(profile.dicasEx || {})[ex]) {
        profile.dicasEx = { ...profile.dicasEx, [ex]: 1 };
        saveProfile();
        abrirDica(true);
      }
    } else if (profile.dicas < 2) {
      profile.dicas++;
      saveProfile();
      abrirDica(true);
    }
  } catch (e) {
    if (sess !== W.sess) return;
    endWorkout(true);
    const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
    toast(e && e.name === "NotAllowedError" ? iphone ? t("Permita a c\xE2mera: no iPhone, abra Ajustes > Apps > Safari > C\xE2mera e escolha Permitir.") : t("Permita o uso da c\xE2mera nas configura\xE7\xF5es do navegador e tente de novo.") : e && (e.name === "NotReadableError" || e.name === "SemImagem") ? t("A c\xE2mera n\xE3o mandou imagem. Feche outros apps que usam a c\xE2mera e tente de novo.") : t("N\xE3o consegui abrir a c\xE2mera neste aparelho."));
    return;
  }
  let lmk;
  if (sess !== W.sess) return;
  if (!landmarker) msg(t("Carregando o detector de movimento\u2026"));
  try {
    lmk = await Promise.race([modelo, new Promise((_, no) => setTimeout(() => no(new Error("demorou")), 45e3))]);
  } catch (e) {
    console.error(e);
    if (sess !== W.sess) return;
    endWorkout(true);
    toast(t("N\xE3o consegui carregar o detector. Verifique a internet e tente de novo."));
    return;
  }
  if (sess !== W.sess) return;
  let fundo = fundoValido(profile.fundo) ? criarFundo(profile.fundo) : null;
  try {
    await ligarRecorte(lmk, !!fundo);
  } catch (e) {
    console.error(e);
    fundo = null;
  }
  if (sess !== W.sess) return;
  // tela sempre acesa: pede sem esperar a resposta, para não atrasar a câmera
  navigator.wakeLock?.request("screen").then((l) => {
    if (sess !== W.sess) l.release().catch(() => {});
    else W.lock = l;
  }).catch(() => {
  });
  const upPulo = { alta: 0.035, normal: 0.05, baixa: 0.07 }[profile.sens] || 0.05;
  const counter = ex === "misto" ? new ContadorMisto(profile.sens, upPulo) : ex ? new ContadorExercicio(ex, profile.sens) : new JumpCounter({ up: upPulo });
  const kcalAgora = () => ex === "misto" ? kcalPartes(counter.partes(active)) : kcalDe(active, profile.kg, ex);
  const premiarSaltos = (n) => {
    if (n % 10 === 0 && !comemorando() && !BONUS[n]) {
      mostrarBolsa(moedasDe(n));
      if (profile.sound && actx && n % 50) somMoedinha(actx);
    }
    if (n % 50 === 0) {
      profile.premios = (profile.premios || 0) + 1;
      saveProfile();
      renderProfile();
      celebrate(n, { actx: profile.sound ? actx : null, vibrate: profile.sound, chegou: () => mostrarBolsa(moedasDe(ex ? counter.saltos : counter.count)) });
      const k50 = kcalAgora(), cf50 = comida(k50);
      kcalPop(tt`\u{1F525} ${num(k50, 1)} kcal queimadas`, cf50 ? cf50.texto : "");
    }
  };
  let mode = "tronco", modeSince = 0;
  let phase = "position", okSince = 0, boa = null, boaT = 0, swBoa = 0, semAreaDesde = 0, foraAvisado = false, startT = 0;
  cordaAnc = null;
  let t0 = 0, active = 0, lastTick = 0, lastSeen = 0, lastJumpAt = 0, lastVT = -1, paused = false;
  let ruimDesde = 0, semCorpoDesde = 0, ultimoReinicio = 0, reinicios = 0, reiniciando = false, lmUlt = null, lmUltT = 0, lmUltQ = 0, tQuadro = 0;
  let quadroNovo = true, ultimoQuadroT = performance.now(), reconectando = false, reconexoes = 0, errosSeguidos = 0, trocandoCPU = false, proxDet = 0, msDet = 30;
  const vigiarQuadros = () => {
    if (!video.requestVideoFrameCallback) return;
    const gen = W.rvfc = (W.rvfc || 0) + 1;
    const marca = (_, info) => {
      tQuadro = info && info.mediaTime > 0 ? info.mediaTime * 1e3 : performance.now();
      if (gen !== W.rvfc || sess !== W.sess) return;
      quadroNovo = true;
      ultimoQuadroT = performance.now();
      video.requestVideoFrameCallback(marca);
    };
    video.requestVideoFrameCallback(marca);
  };
  vigiarQuadros();
  const reconectarCamera = async () => {
    if (reconectando || sess !== W.sess) return;
    reconectando = true;
    reconexoes++;
    msg(t("Reconectando a c\xE2mera\u2026"));
    try {
      pararCamera();
      if (reconexoes > 3 || !await abrirCamera(sess)) throw 0;
      vigiarQuadros();
      W.stream.getVideoTracks().forEach((t) => t.addEventListener("ended", aoTerminarTrilha));
      ultimoQuadroT = performance.now();
      msg("");
    } catch {
      if (sess !== W.sess) return;
      toast(t("A c\xE2mera parou de mandar imagem. Seu treino foi salvo at\xE9 aqui."));
      finish();
    } finally {
      reconectando = false;
    }
  };
  const aoTerminarTrilha = () => {
    if (sess === W.sess && W.running) reconectarCamera();
  };
  if (W.stream) W.stream.getVideoTracks().forEach((t) => t.addEventListener("ended", aoTerminarTrilha));
  const reiniciarRastreio = (now) => {
    if (reiniciando || now - ultimoReinicio < REINICIAR_MS * 2 ** Math.min(reinicios, 4)) return;
    reiniciando = true;
    reinicios++;
    ultimoReinicio = now;
    lmUlt = null;
    const fim = () => {
      reiniciando = false;
    };
    Promise.resolve().then(() => lmk.setOptions({ runningMode: "VIDEO" })).catch(() => {
    }).finally(fim);
    setTimeout(fim, 1e3);
  };
  const counted = () => counter.count;
  W.running = true;
  W.pausa = false;
  W.end = null;
  W.tempos = [];
  W.meta = false;
  W.gravou = false;
  estadoAtual = "";
  const ondas = [];
  chaoY = null;
  let cordaOp = 1;
  const maosDe = seguirMaos(), comCorda = profile.rope && (!ex || ex === "misto");
  const parada = document.createElement("canvas"), paradaX = parada.getContext("2d");
  let ultimoH = 0;
  msg(ex ? "" : t("Fique de frente, com a cabe\xE7a e os ombros na tela"));
  const loop = () => {
    if (!W.running || sess !== W.sess) return;
    W.raf = requestAnimationFrame(loop);
    const [cw, ch] = [innerWidth, innerHeight];
    if (cv.width !== Math.round(cw * DPR_CAM()) || cv.height !== Math.round(ch * DPR_CAM())) fit();
    const now = performance.now();
    const trilhaMuda = !!W.stream && W.stream.getVideoTracks().every((t) => t.muted);
    if (video.currentTime !== lastVT && !trilhaMuda) ultimoQuadroT = now;
    if (!reconectando && (!cameraViva() || !W.pausa && now - ultimoQuadroT > 2500)) reconectarCamera();
    const vw = video.videoWidth, vh = video.videoHeight;
    if (!vw || reconectando) return;
    const sc = Math.max(cw / vw, ch / vh), ox = (cw - vw * sc) / 2, oy = (ch - vh * sc) / 2;
    let lm = null, novo = false, imagem = video, segura = false;
    if (!reiniciando && !trocandoCPU && now >= proxDet && (quadroNovo || video.currentTime !== lastVT)) {
      quadroNovo = false;
      lastVT = video.currentTime;
      novo = true;
      try {
        if (fundo) lm = fundo.detectar(lmk, video, now);
        else {
          // a câmera anda enquanto o detector pensa: guarda esta imagem para mostrar junto com a leitura dela
          if (comCorda && phase === "run") {
            if (parada.width !== vw || parada.height !== vh) {
              parada.width = vw;
              parada.height = vh;
            }
            paradaX.drawImage(video, 0, 0, vw, vh);
            imagem = parada;
          }
          const r = lmk.detectForVideo(video, now);
          lm = r.landmarks && r.landmarks[0] || null;
        }
        errosSeguidos = 0;
      } catch (e) {
        if (++errosSeguidos >= 15 && delegateAtual === "GPU") {
          trocandoCPU = true;
          msg(t("Ajustando o detector para este celular\u2026"));
          trocarParaCPU().then((m) => {
            lmk = m;
            msg("");
            return ligarRecorte(m, !!fundo).catch(() => {
              fundo = null;
            });
          }).catch(() => {
            if (sess === W.sess) {
              endWorkout(true);
              toast(t("N\xE3o consegui carregar o detector. Tente de novo."));
            }
          }).finally(() => {
            trocandoCPU = false;
            errosSeguidos = 0;
          });
        }
      }
      const gasto = performance.now() - now;
      msDet = msDet * 0.8 + gasto * 0.2;
      proxDet = now + Math.max(25, msDet + Math.max(15, msDet * 0.5));
      lmUlt = lm;
      lmUltT = now;
      lmUltQ = tQuadro;
      const lento = !!fundo && fundo.pesado(gasto);
      if (lento || fundo && fundo.semRecorte()) {
        fundo = null;
        ligarRecorte(lmk, false).catch(() => {
        });
        toast(t(lento ? "Este celular ficou lento com o fundo. Voltei para a imagem da c\xE2mera para n\xE3o perder a contagem." : "O fundo n\xE3o funcionou neste celular. Voltei para a imagem da c\xE2mera."));
      }
    } else if (lmUlt && now - lmUltT < 150) lm = lmUlt;
    // celular lento: entre uma leitura e outra a mão anda demais, então segura a imagem que já foi lida
    if (!novo && comCorda && !fundo && lmUlt && phase === "run" && msDet > LENTO_CORDA_MS && now - lmUltT < 400 && parada.width === vw) {
      imagem = parada;
      segura = true;
    }
    ctx.save();
    ctx.clearRect(0, 0, cw, ch);
    // sem ninguém na imagem, mostra a câmera enquanto a pessoa se posiciona; no treino (e no vídeo) a casa não aparece
    const comFundo = !!fundo && fundo.pronto() && (phase === "run" || fundo.temPessoa());
    if (comFundo) fundo.desenharFoto(ctx, cw, ch);
    ctx.translate(cw, 0);
    ctx.scale(-1, 1);
    if (comFundo) {
      fundo.desenharSombra(ctx, ox, oy, vw * sc, vh * sc);
      fundo.desenharPessoa(ctx, ox, oy, vw * sc, vh * sc);
    }
    else ctx.drawImage(imagem, ox, oy, vw * sc, vh * sc);
    ctx.fillStyle = comFundo ? "rgba(0,0,0,.1)" : "rgba(0,0,0,.28)";
    ctx.fillRect(0, 0, cw, ch);
    const run = phase === "run", visMin = run ? VIS_RUN : VIS_POS;
    const shOk = !!lm && [L.ls, L.rs].every((i) => vis(lm, i) > visMin);
    const hipOk = !!lm && [L.lh, L.rh].every((i) => vis(lm, i) > visMin);
    const sw = shOk ? Math.hypot((lm[L.ls].x - lm[L.rs].x) * vw, (lm[L.ls].y - lm[L.rs].y) * vh) / vh : 0;
    let longe = false, perto = false, torsoOk, semPes = false;
    const posEx = ex ? counter.posicao(lm, vw, vh, run) : null;
    if (ex) torsoOk = posEx.ok;
    else if (run) torsoOk = shOk && sw > CORPO.ombrosRun && Math.min(lm[L.ls].x, lm[L.rs].x) > 0.01 && Math.max(lm[L.ls].x, lm[L.rs].x) < 0.99;
    else {
      const corpo = shOk && hipOk;
      const pes = corpo && [0, L.la, L.ra].every((i) => vis(lm, i) > VIS_POS);
      if (pes) {
        const alt = (lm[L.la].y + lm[L.ra].y) / 2 - lm[0].y;
        longe = alt < CORPO.min;
        perto = alt > CORPO.max || lm[0].y < 0.01 || Math.max(lm[L.la].y, lm[L.ra].y) > 0.985;
      } else if (corpo) {
        longe = sw < CORPO.ombrosMin;
        perto = sw > CORPO.ombrosMax;
      }
      semPes = shOk && !hipOk;
      const dentro = corpo && Math.min(lm[L.ls].x, lm[L.rs].x) > 0.02 && Math.max(lm[L.ls].x, lm[L.rs].x) < 0.98;
      torsoOk = corpo && dentro && !longe && !perto;
    }
    if (torsoOk) {
      const want = hipOk ? "tronco" : "ombros";
      if (ex) mode = "";
      else if (!run) {
        mode = want;
        modeSince = 0;
      } else if (want !== mode) {
        if (!modeSince) modeSince = now;
        if (now - modeSince > 600) {
          mode = want;
          modeSince = 0;
          counter.rebase();
        }
      } else modeSince = 0;
      lastSeen = now;
      boa = lm;
      boaT = now;
      swBoa = sw;
    }
    const lmD = torsoOk ? lm : run && boa && now - boaT < MANTER_POSE_MS ? boa : null, swD = torsoOk ? sw : swBoa;
    const P = (i) => [ox + lmD[i].x * vw * sc, oy + lmD[i].y * vh * sc];
    if (novo) {
      if (torsoOk) semCorpoDesde = reinicios = 0;
      else {
        if (!semCorpoDesde) semCorpoDesde = now;
        if (now - semCorpoDesde > REINICIAR_MS) reiniciarRastreio(now);
      }
    }
    if (W.pausa) {
      lastTick = lastSeen = now;
      ctx.restore();
      return;
    }
    if (phase === "position") {
      if (dicaAberta) {
        okSince = 0;
        ruimDesde = 0;
        msg("");
      } else if (torsoOk) {
        if (!okSince) okSince = now;
        ruimDesde = 0;
        msg("");
      } else if (okSince) {
        if (!ruimDesde) ruimDesde = now;
        if (now - ruimDesde >= TOLERA_FALHA_MS) okSince = ruimDesde = 0;
      }
      if (!dicaAberta && !okSince) {
        msg(ex ? posEx.msg : !lm ? t("Procurando voc\xEA\u2026 fique de frente para a c\xE2mera") : semPes ? t("Afaste-se at\xE9 aparecer da cabe\xE7a at\xE9 a cintura") : longe ? t("Chegue um pouco mais perto") : perto ? t("Afaste s\xF3 um pouquinho") : t("Fique no meio da tela, de frente para a c\xE2mera"));
      }
      if (dicaAberta) estado("oculto");
      else estado(okSince ? "pronto" : "fora");
      if (okSince && torsoOk && now - okSince > POSICAO_MS) {
        phase = "run";
        $("stop").hidden = false;
        if (profile.gravar) comecarVideo(counter, goal);
        t0 = lastTick = lastSeen = now;
        beep(1100, 300);
        buzz(60);
        msg("");
        estado("start");
        startT = now;
        semAreaDesde = 0;
        foraAvisado = false;
      }
    } else if (phase === "run") {
      const tracked = now - lastSeen < FOLGA_MS;
      if (tracked) {
        if (paused) {
          paused = false;
          msg("");
        }
        active += (now - lastTick) / 1e3;
      } else if (!paused) {
        paused = true;
        msg(t("Pausado: n\xE3o estou te vendo. Volte para o enquadramento."));
      }
      if (torsoOk) {
        semAreaDesde = 0;
        if (now - startT > 1300) estado("contando");
        if (foraAvisado) {
          foraAvisado = false;
          cueArea("volta");
        }
      } else {
        if (!semAreaDesde) semAreaDesde = now;
        if (now - semAreaDesde > 350) {
          estado("foraRun");
          if (!foraAvisado && cueArea("fora")) foraAvisado = true;
        }
      }
      lastTick = now;
      let y = 0, scale = 0;
      if (torsoOk) {
        const sx = (lm[L.ls].x + lm[L.rs].x) / 2, sy = (lm[L.ls].y + lm[L.rs].y) / 2;
        if (mode === "tronco" && hipOk) {
          const hx = (lm[L.lh].x + lm[L.rh].x) / 2, hy = (lm[L.lh].y + lm[L.rh].y) / 2;
          y = (sy + hy) / 2;
          scale = Math.hypot((sx - hx) * vw, (sy - hy) * vh) / vh;
        } else if (mode === "ombros") {
          y = sy;
          scale = sw * 1.3;
        }
      }
      if (ex && novo) {
        if (!torsoOk) counter.sumiu(now);
        else if (counter.update(lm, vw, vh, now)) {
          W.tempos.push(now);
          ondas.push(novaOnda(now));
          if (counter.pulou) {
            lastJumpAt = now;
            if (profile.ropeSound) somCorda(actx, counter.period);
            else beep(880, 45);
            premiarSaltos(counter.saltos);
          } else if ((ex === "misto" ? counter.doAtual : counter.count) % 10 === 0) {
            beep(880, 90);
            setTimeout(() => beep(1320, 160), 100);
          } else beep(880, 70);
          buzz(20);
          if (ex === "misto") mostrarContagem(counter.doAtual, counter.atual);
          else mostrarContagem(counter.count, ex);
        }
      }
      if (!ex && scale > 0 && novo) {
        const r = counter.update(y, scale, now);
        ultimoH = r.h;
        if (r.jumped) {
          W.tempos.push(now);
          ondas.push(novaOnda(now));
          lastJumpAt = now;
          if (profile.ropeSound) somCorda(actx, counter.period);
          else beep(880, 45);
          buzz(12);
          premiarSaltos(counter.count);
          mostrarContagem(counter.count, ex);
        }
      }
      const k = kcalAgora();
      if (ex === "misto") W.partes = counter.partes(active);
      $("hTime").textContent = mmss(active);
      if (goal.type !== "free") {
        const frac = goal.type === "time" ? active / goal.v : goal.type === "kcal" ? k / goal.v : counter.count / goal.v;
        $("goalfill").style.width = Math.min(100, frac * 100) + "%";
        if (frac >= 1) {
          W.meta = true;
          W.end = { jumps: counter.count, secs: Math.round(active) };
          finish();
          ctx.restore();
          return;
        }
      }
      W.end = { jumps: counter.count, secs: Math.round(active) };
    }
    // nada é desenhado em cima do corpo: só a onda no chão, a corda e, nos exercícios, a barra ao lado
    if (lmD && phase === "run") {
      const swPx = swD * vh * sc, maos = ex === "flexao" || ex === "misto" && counter.postura === "chao";
      if (ex) desenharProfundidade(ctx, counter, TEMA, cw, ch);
      efeitoChao(P, lmD, now, swPx, ondas, ultimoH, !ex, maos);
      if (comCorda) {
        // com fundo trocado, a pessoa desenhada é a da própria leitura: nada a adiantar
        const maosAgora = maosDe(P, lmD, swPx, comFundo || segura ? lmUltQ : tQuadro, novo && lmD === lm);
        cordaOp += ((!ex || counter.mostraCorda ? 1 : 0) - cordaOp) * 0.25;
        if (cordaOp > 0.03) drawRope(P, lmD, now, ex ? counter.pulo : counter, lastJumpAt, swPx, cw, ch, cordaOp, maosAgora);
        else cordaAnc = null;
      }
    }
    ctx.restore();
  };
  loop();
}
var novaOnda = (t0) => ({ t0, sp: Array.from({ length: 10 }, (_, i) => ({ a: Math.PI * (0.08 + 0.84 * i / 9) + (Math.random() - 0.5) * 0.2, v: 0.6 + Math.random() * 0.8 })) });
function chaoDe(P, lm, swPx, maos) {
  if (maos) { // flexão: o chão fica na altura das mãos
    const m = [L.lw, L.rw].filter((i) => vis(lm, i) > 0.3).map((i) => P(i)), o = [P(L.ls), P(L.rs)];
    return { x: (o[0][0] + o[1][0]) / 2, y: m.length ? Math.max(...m.map((p) => p[1])) + swPx * 0.08 : (o[0][1] + o[1][1]) / 2 + swPx * 1.2 };
  }
  const pes = [L.la, L.ra, 29, 30, 31, 32].filter((i) => vis(lm, i) > 0.3).map((i) => P(i));
  if (pes.length) return { x: pes.reduce((a2, p) => a2 + p[0], 0) / pes.length, y: Math.max(...pes.map((p) => p[1])) + swPx * 0.04 };
  const a = P(L.ls), b2 = P(L.rs);
  return { x: (a[0] + b2[0]) / 2, y: (a[1] + b2[1]) / 2 + swPx * 3.6 };
}
function efeitoChao(P, lm, now, swPx, ondas, h, sombra, maos) {
  const c = chaoDe(P, lm, swPx, maos);
  // no ar os pés sobem, mas a sombra e a onda ficam no chão
  if (maos) chaoY = null;
  else c.y = chaoY = chaoY === null ? c.y : suave(chaoY, c.y, c.y > chaoY ? 0.5 : 0.02);
  const alt = Math.min(0.6, Math.max(0, h) * 2.5), rx = swPx * 0.95 * (1 - alt * 0.5);
  ctx.save();
  if (sombra) {
    ctx.fillStyle = "rgba(0,0,0,.38)";
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, rx, rx * 0.22, 0, 0, 7);
    ctx.fill();
  }
  for (let i = ondas.length - 1; i >= 0; i--) {
    const o = ondas[i], a = (now - o.t0) / 700;
    if (a >= 1) {
      ondas.splice(i, 1);
      continue;
    }
    const r = swPx * 0.8 + a * swPx * 2.4;
    ctx.globalAlpha = 1 - a;
    ctx.shadowColor = TEMA.c2;
    ctx.shadowBlur = 18;
    ctx.lineWidth = 2 + 7 * (1 - a);
    ctx.strokeStyle = TEMA.c1;
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, r, r * 0.24, 0, 0, 7);
    ctx.stroke();
    ctx.lineWidth = 2 + 4 * (1 - a);
    ctx.strokeStyle = TEMA.c2;
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, r * 0.65, r * 0.65 * 0.24, 0, 0, 7);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#fff3b0";
    for (const sp of o.sp) {
      const d = a * sp.v * swPx * 1.6;
      ctx.beginPath();
      ctx.arc(c.x + Math.cos(sp.a) * d * 1.6, c.y - Math.sin(sp.a) * d * 0.9 - a * swPx * 0.25, 4 * (1 - a) + 1, 0, 7);
      ctx.fill();
    }
  }
  ctx.restore();
}
var LENTO_CORDA_MS = 60;
var cordaAnc = null, chaoY = null;
var suave = (ant, alvo, a) => ant === void 0 ? alvo : ant + (alvo - ant) * a;
function drawRope(P, lm, now, counter, lastJumpAt, swPx, cw, ch, op, maos) {
  // o cabo fica dentro da mão e a corda sai da ponta dele
  const cabo = swPx * 0.16, ponta = (m) => [m.x + m.dir[0] * cabo, m.y + m.dir[1] * cabo];
  const [lx0, ly0] = ponta(maos.l), [rx0, ry0] = ponta(maos.r);
  // sola do pé: calcanhar e ponta (o tornozelo fica acima dela)
  const feet = [L.la, L.ra, 29, 30, 31, 32].filter((i) => vis(lm, i) > 0.25).map((i) => P(i)[1]);
  const nose = P(L.nose)[1];
  const feetY0 = feet.length ? Math.max(...feet) + swPx * 0.2 : (ly0 + ry0) / 2 + swPx * 2.6, headY0 = Math.min(nose - swPx * 1.05, (ly0 + ry0) / 2 - swPx * 2);
  const A = cordaAnc || (cordaAnc = {});
  A.lx = lx0;
  A.ly = ly0;
  A.rx = rx0;
  A.ry = ry0;
  A.fy = suave(A.fy, feetY0, feetY0 > A.fy ? 0.5 : 0.02); // guarda a altura do chão: no ar os pés sobem e a corda passa por baixo
  A.hy = suave(A.hy, headY0, headY0 < A.hy ? 0.5 : 0.02); // guarda o ponto mais alto da cabeça no pulo
  const hy = (A.ly + A.ry) / 2, topo = Math.max(12, A.hy), base = Math.min(ch - 12, A.fy);
  const ativo = now - lastJumpAt < 1400;
  const nivel2 = ativo ? nivelCorda((now - counter.lastTake) / counter.period % 1) : -1;
  const alfa = ativo ? visivelCorda(nivel2) : 1;
  if (alfa > 0) {
    const giro = 1 - (1 - Math.min(1, Math.abs(nivel2) / 0.8)) ** 3; // passa rápido pelo corpo: quando aparece, já está acima da cabeça ou no chão
    const alvo = nivel2 >= 0 ? hy + (topo - hy) * giro : hy + (base - hy) * giro;
    const dx = Math.abs(A.rx - A.lx), dir = A.lx < A.rx ? 1 : -1;
    const larg = Math.max(swPx * 1.8, dx + swPx * 0.9), e = (larg - dx) / 2 * 2.6, cy = hy + (alvo - hy) * 1.33;
    const g = ctx.createLinearGradient(A.lx, 0, A.rx, 0);
    g.addColorStop(0, TEMA.c2);
    g.addColorStop(0.5, TEMA.c1);
    g.addColorStop(1, TEMA.c2);
    const caminho = () => {
      ctx.beginPath();
      ctx.moveTo(A.lx, A.ly);
      ctx.bezierCurveTo(A.lx - dir * e, cy, A.rx + dir * e, cy, A.rx, A.ry);
    };
    ctx.save();
    ctx.lineCap = "round";
    ctx.globalAlpha = op * alfa * 0.35;
    ctx.strokeStyle = TEMA.c2;
    ctx.lineWidth = 17;
    ctx.shadowColor = TEMA.c1;
    ctx.shadowBlur = 26;
    caminho();
    ctx.stroke();
    ctx.globalAlpha = op * alfa;
    ctx.strokeStyle = g;
    ctx.lineWidth = 7;
    ctx.shadowBlur = 14;
    caminho();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(255,255,255,.8)";
    ctx.lineWidth = 2;
    caminho();
    ctx.stroke();
    ctx.restore();
  }
  ctx.save();
  ctx.globalAlpha = op;
  ctx.lineCap = "round";
  for (const [m, x, y] of [[maos.l, A.lx, A.ly], [maos.r, A.rx, A.ry]]) {
    ctx.strokeStyle = "#1c1c1c";
    ctx.lineWidth = Math.max(7, swPx * 0.11);
    ctx.beginPath();
    ctx.moveTo(m.x - m.dir[0] * cabo, m.y - m.dir[1] * cabo);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.fillStyle = TEMA.c1;
    ctx.beginPath();
    ctx.arc(x, y, Math.max(5, swPx * 0.075), 0, 7);
    ctx.fill();
  }
  ctx.restore();
}
var dicaCordaHtml = null;
function montarDica() {
  const ol = document.querySelector("#dica ol"), ex = W.ex;
  if (!ol) return;
  if (dicaCordaHtml === null) dicaCordaHtml = ol.innerHTML;
  document.querySelector("#dica svg").toggleAttribute("hidden", !!ex);
  if (!ex) {
    ol.innerHTML = dicaCordaHtml;
    return;
  }
  ol.innerHTML = "";
  for (const d of EXERCICIOS[ex].dicas) {
    const li = document.createElement("li");
    li.textContent = t(d);
    ol.appendChild(li);
  }
}
function abrirDica(sim) {
  dicaAberta = !!sim;
  if (sim) montarDica();
  $("dica").hidden = !sim;
}
$("dicaOk").addEventListener("click", () => abrirDica(false));
$("ajuda").addEventListener("click", () => abrirDica(true));
var kcalPopT = 0;
function kcalPop(t1, t2, tent = 0) {
  if (comemorando()) {
    if (tent < 5) setTimeout(() => {
      if (W.running) kcalPop(t1, t2, tent + 1);
    }, 1200);
    return;
  }
  const el = $("kcalPop");
  $("kcalPopA").textContent = t1;
  $("kcalPopB").textContent = t2;
  el.hidden = false;
  el.classList.remove("show");
  void el.offsetWidth;
  el.classList.add("show");
  clearTimeout(kcalPopT);
  kcalPopT = setTimeout(() => {
    el.hidden = true;
  }, 3400);
}
// ---- vídeo do treino (fica só no celular até a pessoa salvar ou compartilhar)
var video1 = { file: null, url: "", salvo: false, vez: 0 };
function comecarVideo(counter, goal) {
  const ok = iniciarGravacao({
    camadas: [cv, $("fx")],
    actx,
    tema: () => TEMA,
    lerEstado: () => {
      const segs = W.end ? W.end.secs : 0, k = W.partes ? kcalPartes(W.partes) : kcalDe(segs, profile.kg, W.ex), misto = W.ex === "misto";
      return {
        contagens: exsDoPlacar(W.ex).map((e) => ({ n: misto ? counter.feitos[e] || 0 : counter.count, rotulo: nomeNoPlacar(e), atual: !misto || counter.count > 0 && counter.atual === e, maior: misto && !e })),
        moedaNoAr: $("workout").classList.contains("altura"),
        segs,
        kcal: k,
        frac: goal.type === "free" ? 0 : (goal.type === "time" ? segs : goal.type === "kcal" ? k : counter.count) / goal.v,
        moedas: W.ex && !misto ? null : +$("bolsaN").textContent
      };
    },
    aoLimite: () => {
      $("recPill").hidden = true;
      toast(t("O vídeo chegou a 10 minutos e parou de gravar. O treino continua."));
    }
  });
  W.gravou = ok;
  $("recPill").hidden = !ok;
  $("recPill").classList.remove("parado");
  if (!ok) toast(t("Não consegui gravar o vídeo neste aparelho. O treino continua normal."));
}
function limparVideo() {
  video1.vez++;
  const el = $("rVideo");
  try { el.pause(); } catch {}
  el.removeAttribute("src");
  if (video1.url) URL.revokeObjectURL(video1.url);
  video1.file = null;
  video1.url = "";
  video1.salvo = false;
  $("rVideoBox").hidden = true;
}
async function fecharVideo() {
  const vez = ++video1.vez;
  $("rVideoBox").hidden = false;
  $("rVideo").hidden = true;
  $("rVideoBtn").hidden = true;
  $("rVideoMsg").textContent = t("Preparando o vídeo…");
  const file = await terminarGravacao().catch(() => null);
  if (vez !== video1.vez) return;
  if (!file) {
    $("rVideoMsg").textContent = t("O vídeo não ficou pronto neste aparelho. No próximo treino, use a Gravação de Tela do celular.");
    return;
  }
  video1.file = file;
  video1.url = URL.createObjectURL(file);
  $("rVideo").src = video1.url;
  $("rVideo").hidden = false;
  $("rVideoBtn").hidden = false;
  $("rVideoMsg").textContent = tt`${num(file.size / 1048576, 1)} MB · só neste celular. Salve antes de sair desta tela.`;
}
var podePerderVideo = () => !video1.file || video1.salvo || confirm(t("O vídeo ainda não foi salvo. Sair mesmo assim?"));
$("rVideoBtn").addEventListener("click", async () => {
  const file = video1.file;
  if (!file) return;
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file] });
      video1.salvo = true;
      return;
    }
  } catch (e) {
    if (e && e.name === "AbortError") return;
  }
  const a = document.createElement("a");
  a.href = video1.url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  video1.salvo = true;
  toast(t("Vídeo salvo nos downloads."));
});
function endWorkout(silent, manterCamera) {
  $("recPill").hidden = true;
  if (!manterCamera) descartarGravacao();
  abrirDica(false);
  estado("oculto");
  pararComemoracao();
  $("kcalPop").hidden = true;
  $("pausa").hidden = true;
  W.pausa = false;
  W.sess++;
  W.running = false;
  cancelAnimationFrame(W.raf);
  if (manterCamera && cameraViva()) {
    clearTimeout(W.soltarT);
    W.soltarT = setTimeout(pararCamera, 3e4);
  } else pararCamera();
  try {
    W.lock && W.lock.release();
  } catch {
  }
  W.lock = null;
  $("workout").hidden = true;
  $("cd").hidden = true;
}
function finish() {
  const e = W.end || { jumps: 0, secs: 0 }, ex = W.ex || "";
  endWorkout(false, true);
  limparVideo();
  if (e.jumps < 1 || e.secs < 3) {
    descartarGravacao();
    toast(t("Treino muito curto, nada foi salvo."));
    return;
  }
  // exercício guarda jumps: 0 e reps: N, para nunca somar nos saltos nem no ranking.
  // "Tudo junto" vira um treino por exercício; os saltos dele valem moedas e ranking.
  const partes = ex === "misto" ? W.partes || [] : [{ ex, n: e.jumps, secs: e.secs }];
  const agora = Date.now();
  const itens = partes.map((x, i) => {
    const secs = ex === "misto" ? Math.max(x.ex ? 3 : 5, Math.ceil(x.n / 2.5), Math.round(x.secs)) : x.secs;
    const feito = x.ex ? { jumps: 0, ex: x.ex, reps: x.n } : { jumps: x.n };
    return { t: agora - i, ...feito, secs, kcal: +kcalDe(x.secs, profile.kg, x.ex).toFixed(1) };
  });
  const k = kcalPartes(partes), item = { ...itens[0], jumps: itens.reduce((a, x) => a + x.jumps, 0), secs: e.secs, kcal: +k.toFixed(1), ...ex ? { ex } : {} };
  const ganhou = moedasDe(item.jumps), saldo = saldoMoedas() + ganhou;
  history.unshift(...itens);
  store.set("rj.moedas", saldo);
  history = history.slice(0, 500);
  store.set("rj.hist", history);
  store.set("rj.altura", Math.max(store.get("rj.altura", 0) || 0, item.jumps));
  renderAlturas();
  // vários exercícios: um número grande para cada; um só: como sempre
  const varios = partes.length > 1;
  $("rJumps").hidden = $("rUn").hidden = varios;
  $("rJumps").textContent = num(e.jumps);
  $("rUn").textContent = unidade(e.jumps, varios ? ex : partes[0].ex);
  $("rPartes").hidden = !varios;
  $("rPartes").innerHTML = varios ? partes.map((x) => `<div><b>${num(x.n)}</b><span>${esc(unidade(x.n, x.ex))}</span></div>`).join("") : "";
  $("rPaceUn").textContent = ex ? t("por minuto") : t("saltos/min");
  $("rTime").textContent = mmss(e.secs);
  $("rKcal").textContent = num(k, 1);
  $("rPace").textContent = num(Math.round(e.jumps / e.secs * 60));
  const cf = comida(k);
  $("kcalRes").hidden = !cf;
  if (cf) {
    $("rEmoji").textContent = cf.emoji;
    $("rKcalTxt").textContent = tt`Voc\xEA queimou ${num(k, 1)} kcal`;
    $("rFood").textContent = cf.texto;
  }
  const alt = melhorAltura(item.jumps);
  $("rAltura").hidden = !ganhou;
  if (ganhou) {
    $("rAltNome").textContent = `+${num(ganhou)} ${ganhou === 1 ? t("moeda") : t("moedas")}`;
    $("rAltSaldo").textContent = tt`Saldo: ${num(saldo)}`;
    pintarMoeda($("rAltCv"), alt, !matchMedia("(prefers-reduced-motion: reduce)").matches);
  }
  $("rMeta").hidden = !W.meta;
  const rt = ex ? null : ritmoDe(W.tempos || []);
  $("rRitmo").textContent = rt ? tt`Ritmo est\xE1vel: ${rt.estavel}% \xB7 cad\xEAncia m\xE9dia: ${rt.cadencia} saltos/min` : "";
  W.last = { ...item, n: e.jumps, partes: partes.map((x) => ({ ex: x.ex, n: x.n })), comida: cf ? `${cf.emoji} ${cf.texto}` : "", altura: alt, moedas: ganhou, ritmo: rt ? tt`Ritmo est\xE1vel ${rt.estavel}% \xB7 ${rt.cadencia} saltos/min` : "" };
  $("rRank").textContent = "";
  $("result").hidden = false;
  $("result").scrollTop = 0;
  if (W.gravou) fecharVideo();
  if (!token) {
    $("rRank").textContent = !item.jumps ? t("Treino salvo neste celular.") : t("Treino salvo neste celular. Crie uma conta para entrar no ranking.");
    renderHome();
    return;
  }
  // o pulo vai por último: a resposta dele traz a posição no ranking
  pending.push(...itens.map(({ kcal: _, ...x }) => x).reverse());
  store.set("rj.pending", pending);
  $("rRank").textContent = t("Enviando\u2026");
  flush().then((d) => {
    $("rRank").textContent = d && d.posicao ? tt`Voc\xEA est\xE1 em ${d.posicao}\xBA no ranking da semana.` : d && d.ok ? t("Treino salvo na sua conta.") : pending.length ? t("Sem conex\xE3o: o treino ser\xE1 enviado quando a internet voltar.") : "";
  });
}
async function flush() {
  if (!token || !pending.length) return null;
  let last = null;
  for (const it of [...pending]) {
    try {
      const { ok, status, d } = await api("/api/score", { method: "POST", body: { jumps: it.jumps, secs: it.secs, t: it.t, pub: profile.rank, ...it.ex ? { ex: it.ex, reps: it.reps, carga: it.carga } : {} } });
      if (ok) {
        last = d;
        pending = pending.filter((x) => x !== it);
      } else if (status >= 400 && status < 500 && status !== 401 && status !== 402 && status !== 429) pending = pending.filter((x) => x !== it);
      else break;
    } catch {
      break;
    }
  }
  store.set("rj.pending", pending);
  return last;
}
$("start").addEventListener("click", startWorkout);
$("cancel").addEventListener("click", () => endWorkout());
$("stop").addEventListener("click", () => {
  if (!W.running) return;
  const e = W.end || { jumps: 0, secs: 0 };
  W.pausa = true;
  pararComemoracao();
  $("pausaInfo").textContent = `${W.partes && W.partes.length ? textoPartes(W.partes) : `${num(e.jumps)} ${unidade(e.jumps, W.ex)}`} \xB7 ${mmss(e.secs)}`;
  pausarGravacao(true);
  $("recPill").classList.add("parado");
  $("pausa").hidden = false;
});
$("pContinuar").addEventListener("click", () => {
  W.pausa = false;
  pausarGravacao(false);
  $("recPill").classList.remove("parado");
  $("pausa").hidden = true;
});
$("pEncerrar").addEventListener("click", finish);
$("rDeNovo").addEventListener("click", () => {
  if (!podePerderVideo()) return;
  limparVideo();
  $("result").hidden = true;
  startWorkout();
});
$("rClose").addEventListener("click", () => {
  if (!podePerderVideo()) return;
  limparVideo();
  pararCamera();
  $("result").hidden = true;
  show("home");
});
$("rShare").addEventListener("click", async () => {
  const it = W.last;
  if (!it) return;
  const text = it.ex ? tt`Fiz ${frasePartes(it.partes)} em ${mmss(it.secs)} no Ronald Jump e queimei ${num(it.kcal, 1)} kcal. Venha treinar tamb\xE9m!` : tt`Fiz ${it.jumps} saltos em ${mmss(it.secs)} no Ronald Jump e queimei ${num(it.kcal, 1)} kcal. Venha saltar tamb\xE9m!`;
  try {
    const blob = await gerarCartao({ contagens: it.partes.map((x) => ({ n: num(x.n), rotulo: unidade(x.n, x.ex) })), treino: !!it.ex, secs: it.secs, kcal: num(it.kcal, 1), comida: it.comida, altura: it.altura, moedas: it.moedas, ritmo: it.ritmo, site: location.host });
    const file = blob && new File([blob], "ronald-jump-treino.png", { type: "image/png" });
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: "Ronald Jump", text });
      return;
    }
    if (blob) {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "ronald-jump-treino.png";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4e3);
      toast(t("Imagem salva. Poste nos seus Stories!"));
      return;
    }
  } catch (e) {
    if (e && e.name === "AbortError") return;
  }
  try {
    if (navigator.share) await navigator.share({ title: "Ronald Jump", text, url: location.origin });
    else {
      await navigator.clipboard.writeText(text + " " + location.origin);
      toast(t("Texto copiado."));
    }
  } catch {
  }
});
// ---- compartilhar o app (Perfil): sempre o endereço oficial, mesmo no site de teste ou no app das lojas
var LINK_CONVITE = "https://app.ronaldjump.com.br";
$("convBtn").addEventListener("click", async () => {
  const text = t("Pule comigo no Ronald Jump! O app conta seus saltos pela c\xE2mera do celular.");
  if (navigator.share) {
    try {
      await navigator.share({ title: "Ronald Jump", text, url: LINK_CONVITE });
      return;
    } catch (e) {
      if (e && e.name === "AbortError") return;
    }
  }
  try {
    await navigator.clipboard.writeText(text + " " + LINK_CONVITE);
    toast(t("Link copiado. Agora \xE9 s\xF3 colar na conversa."));
  } catch {
    toast(tt`Copie o link: ${LINK_CONVITE}`);
  }
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) return;
  if (W.running) finish();
  else if (!$("workout").hidden) endWorkout(true);
  pararCamera();
});
function irParaEntrar() {
  try {
    location.replace("/entrar.html");
  } catch {
    abrirAuth();
  }
}
function abrirAuth() {
  $("auth").hidden = false;
  $("aErr").textContent = "";
}
$("authForm").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const err = (t) => {
    $("aErr").textContent = t;
  };
  err("");
  const email = $("aEmail").value.trim(), password = $("aPass").value;
  if (!email || !password) return err(t("Preencha e-mail e senha."));
    $("aSubmit").disabled = true;
  try {
    const r = await api("/api/login", { method: "POST", body: { email, password } });
    if (!r.ok) return err(r.d.erro || t("N\xE3o foi poss\xEDvel continuar."));
    token = r.d.token;
    store.set("rj.token", token);
    $("aPass").value = "";
    await iniciar();
  } catch {
    err(t("Sem conex\xE3o. Tente de novo."));
  } finally {
    $("aSubmit").disabled = false;
  }
});
$("sChange").addEventListener("click", async () => {
  const r = await api("/api/password", { method: "POST", body: { senhaAtual: $("sOld").value, novaSenha: $("sNew").value } }).catch(() => null);
  if (r && r.ok) {
    $("sOld").value = "";
    $("sNew").value = "";
    toast(t("Senha alterada. Os outros aparelhos foram desconectados."));
  } else toast(r && r.d.erro || t("N\xE3o foi poss\xEDvel alterar agora."));
});
$("sAll").addEventListener("click", async () => {
  try {
    await api("/api/logout-all", { method: "POST" });
  } catch {
  }
  sairLocal();
  toast(t("Voc\xEA saiu de todos os aparelhos."));
});
async function baixar(rota, nome) {
  try {
    const r = await fetch(API + rota, { headers: { Authorization: "Bearer " + token } });
    if (!r.ok) throw 0;
    const blob = await r.blob(), a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = nome;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4e3);
  } catch {
    toast(t("N\xE3o foi poss\xEDvel baixar agora."));
  }
}
var baixarDados = () => baixar("/api/export", "meus-dados-ronald-jump.json");
$("sExport").addEventListener("click", baixarDados);
$("contratoBtn").addEventListener("click", () => baixar("/api/contrato", "meu-contrato-ronald-jump.html"));
async function sair() {
  if (!confirm(t("Sair da conta neste celular?"))) return;
  try {
    await api("/api/logout", { method: "POST" });
  } catch {
  }
  sairLocal();
}
$("logout").addEventListener("click", sair);
$("logout2").addEventListener("click", sair);
async function excluirConta(campo) {
  const pw = $(campo).value;
  if (!pw) return toast(t("Digite sua senha para confirmar."));
  const r = await api("/api/account", { method: "DELETE", body: { password: pw } }).catch(() => null);
  if (r && r.ok) {
    $(campo).value = "";
    sairLocal();
    toast(t("Conta exclu\xEDda."));
  } else toast(r && r.d.erro || t("N\xE3o foi poss\xEDvel excluir agora."));
}
$("delAcc").addEventListener("click", () => excluirConta("dPass"));
$("acDel").addEventListener("click", () => excluirConta("acPass"));
function aplicarUsuario(u) {
  user = u;
  store.set("rj.user", u);
  profile.name = u.name;
  profile.country = u.country;
  if (u.kg) profile.kg = u.kg;
  if (typeof u.ranking === "boolean") profile.rank = u.ranking;
  saveProfile();
  $("pEmail").textContent = u.email;
  $("pNomeTopo").textContent = u.name;
  $("pPeso").checked = u.pesoOk !== false;
  $("contratoInfo").textContent = u.aceite ? tt`Aceito em ${new Date(u.aceite.em).toLocaleDateString(LOCALE)}, vers\xE3o ${u.aceite.versao}` : "";
  $("contratoCard").hidden = !u.aceite;
  $("pEmailTopo").textContent = u.email;
  renderProfile();
  carregarMinhaFoto();
  mostrarEmail();
}
var emailAtivo = false;
function mostrarEmail() {
  const ok = !!(user && user.emailOk);
  $("pEmailSelo").hidden = !(user && (ok || emailAtivo));
  $("pEmailSelo").textContent = ok ? t("\u2713 E-mail confirmado") : t("E-mail n\xE3o confirmado");
  $("pEmailSelo").className = "selo " + (ok ? "ok" : "pend");
  $("pConfirma").hidden = !(user && !ok && emailAtivo);
  $("pConfirmaEmail").textContent = user ? user.email : "";
}
$("pConfirmaBtn").addEventListener("click", async () => {
  const r = await api("/api/email/reenviar", { method: "POST" }).catch(() => null);
  if (r && r.ok) {
    if (r.d.jaConfirmado && user) {
      user.emailOk = true;
      store.set("rj.user", user);
      mostrarEmail();
      return toast(t("Seu e-mail j\xE1 est\xE1 confirmado."));
    }
    toast(t("Link enviado. Confira sua caixa de entrada e o spam."));
  } else toast(r && r.d.erro || t("N\xE3o foi poss\xEDvel enviar agora."));
});
var cobranca = { ativa: false, url: "" };
function precisaComprar() {
  return cobranca.ativa && !!user && user.acesso === false;
}
function mostrarPaywall() {
  $("pwEmail").textContent = user ? user.email : "";
  $("pwComprar").href = cobranca.url || "/conheca.html";
  $("paywall").hidden = false;
}
$("pwJa").addEventListener("click", async () => {
  $("pwJa").disabled = true;
  const r = await api("/api/me").catch(() => null);
  $("pwJa").disabled = false;
  if (!r || !r.ok) return toast(r && r.d.erro || t("Sem conex\xE3o. Tente de novo."));
  aplicarUsuario(r.d.user);
  if (precisaComprar()) return toast(t("Ainda n\xE3o encontramos sua compra. Confira se usou o mesmo e-mail."));
  $("paywall").hidden = true;
  toast(t("Acesso liberado! Bom treino."));
  if (!profile.boas) abrirBoas();
  flush();
});
$("pwSair").addEventListener("click", async () => {
  await api("/api/logout", { method: "POST" }).catch(() => null);
  sairLocal();
  irParaEntrar();
});
async function iniciar() {
  if (!token) {
    if (store.get("rj.guest", false)) {
      try {
        const h = await (await fetch(API + "/api/health", { cache: "no-store" })).json();
        contratoVersao = h && h.contrato || "";
        if (h && h.cobranca) {
          store.set("rj.guest", false);
          return irParaEntrar();
        }
      } catch {
      }
      entrar();
      return;
    }
    return irParaEntrar();
  }
  let r = null;
  try {
    r = await api("/api/me");
  } catch {
  }
  if (!r) {
    if (user) {
      aplicarUsuario(user);
      entrar();
    } else irParaEntrar();
    return;
  }
  if (!r.ok) {
    if (r.status === 401) return irParaEntrar();
    toast(t("Servidor indispon\xEDvel agora. Tente de novo em instantes."));
    if (user) {
      aplicarUsuario(user);
      entrar();
    } else abrirAuth();
    return;
  }
  emailAtivo = !!r.d.emailAtivo;
  contratoVersao = r.d.contrato || "";
  cobranca = { ativa: !!r.d.cobrancaAtiva, url: r.d.comprarUrl || "" };
  aplicarUsuario(r.d.user);
  lembretes.sincronizar(r.d.lembrete);
  if (precisaComprar()) mostrarPaywall();
  const srv = r.d.workouts.map((w) => ({ t: w.t, jumps: w.jumps, secs: w.secs, kcal: +kcal(w.secs, profile.kg).toFixed(1) })).concat((r.d.exercicios || []).filter((w) => exercicioValido(w.ex)).map((w) => ({ t: w.t, jumps: 0, ex: w.ex, reps: w.reps, ...w.carga ? { carga: w.carga } : {}, secs: w.secs, kcal: +kcalDe(w.secs, profile.kg, w.ex).toFixed(1) })));
  const ts = new Set(srv.map((x) => x.t));
  if (Number.isFinite(r.d.moedas)) store.set("rj.moedas", r.d.moedas + pending.filter((p) => !ts.has(p.t)).reduce((a, p) => a + moedasDe(p.jumps), 0));
  history = [...pending.filter((p) => !ts.has(p.t)).map((p) => ({ ...p, kcal: +kcalDe(p.secs, profile.kg, p.ex).toFixed(1) })), ...srv].sort((a, b) => b.t - a.t);
  store.set("rj.hist", history);
  entrar();
  flush();
}
function entrar() {
  $("auth").hidden = true;
  document.body.classList.toggle("convidado", !token);
  renderExercicio();
  renderProfile();
  show("home");
  if (precisaAceitar()) return abrirAceite();
  if (!profile.boas && $("paywall").hidden) abrirBoas();
}
// ---- contrato e LGPD: aparece uma vez por versão do contrato, para quem tem conta e para quem usa sem conta.
// Sem internet não aparece (não dá para registrar): fica para a próxima abertura.
var contratoVersao = "";
function precisaAceitar() {
  if (!contratoVersao) return false;
  const a = token ? user && user.aceite : store.get("rj.aceite", null);
  return !(a && a.versao === contratoVersao);
}
function abrirAceite() {
  $("aceite").hidden = false;
  $("acErr").textContent = "";
  $("screens").inert = $("nav").inert = true;
  $("acTit").focus();
}
function fecharAceite() {
  $("aceite").hidden = true;
  $("screens").inert = $("nav").inert = false;
  if (!profile.boas && $("paywall").hidden) abrirBoas();
}
$("acForm").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const err = (m) => {
    $("acErr").textContent = m;
  };
  const resp = (n) => (document.querySelector(`input[name=${n}]:checked`) || {}).value;
  err("");
  if (!$("ac18").checked || !$("acOk").checked) return err(t("Para continuar, confirme que tem 18 anos ou mais e aceite o contrato."));
  if (!token) {
    store.set("rj.aceite", { versao: contratoVersao, em: Date.now() });
    return fecharAceite();
  }
  const peso = resp("acPeso"), rank = resp("acRank");
  if (!peso || !rank) return err(t("Responda \xE0s perguntas sobre o peso e o ranking."));
  $("acGo").disabled = true;
  const r = await api("/api/aceite", { method: "POST", body: { versao: contratoVersao, maior18: true, contrato: true, peso: peso === "1", ranking: rank === "1", ...peso === "1" ? { kg: profile.kg } : {} } }).catch(() => null);
  $("acGo").disabled = false;
  if (!r || !r.ok) return err(r && r.d.erro || t("Sem conex\xE3o. Tente de novo."));
  aplicarUsuario(r.d.user);
  fecharAceite();
});
$("acNao").addEventListener("click", () => {
  $("acSaida").hidden = false;
  $("acSaida").scrollIntoView({ block: "nearest" });
});
$("acBaixar").addEventListener("click", baixarDados);
$("acSair").addEventListener("click", async () => {
  if (!token) { // sem conta: volta para a entrada sem apagar os treinos deste celular
    store.set("rj.guest", false);
    return irParaEntrar();
  }
  await api("/api/logout", { method: "POST" }).catch(() => null);
  sairLocal();
});
var boasI = 0;
function abrirBoas() {
  boasI = 0;
  $("boas").hidden = false;
  mostrarBoas();
}
function mostrarBoas() {
  document.querySelectorAll("#boas .slide").forEach((el, i) => {
    el.hidden = i !== boasI;
  });
  document.querySelectorAll("#boas .pts i").forEach((el, i) => el.classList.toggle("on", i === boasI));
  $("boasNext").textContent = boasI === 2 ? t("Come\xE7ar") : t("Pr\xF3ximo");
}
$("boasNext").addEventListener("click", () => {
  if (boasI < 2) {
    boasI++;
    mostrarBoas();
  } else {
    $("boas").hidden = true;
    profile.boas = 1;
    saveProfile();
  }
});
$("boasPular").addEventListener("click", () => {
  $("boas").hidden = true;
  profile.boas = 1;
  saveProfile();
});
var lembretes = criarLembretes({ $, api, store, toast, instalar: () => abrirInstalar(), usuario: () => token ? user : null, abrirPerfil: () => show("profile") });
renderExercicio();
renderProfile();
renderHome();
iniciar();
var LINK_APP = location.origin + "/";
function atualizarInstalacao() {
  const inst = jaInstalado(), fechadoEm = +store.get("rj.ctaAppFechado", 0), inf = infoAtual();
  $("instStatus").textContent = inst ? t("\u2705 App instalado neste aparelho") : inf.desktop ? t("No computador ou no celular (com c\xF3digo QR)") : t("\xCDcone na tela inicial, abre como app");
  $("instBtn").hidden = inst;
  $("ctaApp").hidden = inst || Date.now() - fechadoEm < 7 * 864e5;
  lembretes.convite();
  $("ctaAppTxt").textContent = inf.desktop ? t("Instale no computador ou escaneie o QR para usar no celular.") : t("Abre como app, sem digitar o endere\xE7o.");
}
async function abrirInstalar() {
  const g = await instalarAgora(LINK_APP);
  if (!g) return;
  if (g.feito) {
    toast(t("Instalando\u2026"));
    return;
  }
  renderGuia($("instGuia"), g, LINK_APP);
  $("instSheet").hidden = false;
}
$("instBtn").addEventListener("click", abrirInstalar);
$("ctaAppBtn").addEventListener("click", abrirInstalar);
$("instFechar").addEventListener("click", () => {
  $("instSheet").hidden = true;
});
$("ctaAppX").addEventListener("click", () => {
  store.set("rj.ctaAppFechado", Date.now());
  $("ctaApp").hidden = true;
  lembretes.convite();
});
window.addEventListener("rj-instalado", () => {
  $("instSheet").hidden = true;
  atualizarInstalacao();
  toast(t("App instalado! Abra pelo \xEDcone."));
});
atualizarInstalacao();
var versaoNova = 0;
var buildNovo = "";
var novidades = [];
function mostrarAtualizacao(estadoAtu) {
  const tem = estadoAtu === "nova";
  $("versaoApp").textContent = t("Vers\xE3o ") + VERSAO;
  $("avisoAtu").hidden = !tem;
  $("atuStatus").textContent = tem ? tt`H\xE1 uma vers\xE3o nova (${versaoNova}). Voc\xEA continua logado.` : estadoAtu === "erro" ? t("Sem internet: n\xE3o consegui verificar.") : estadoAtu === "verificando" ? t("Verificando\u2026") : t("\u2705 Voc\xEA est\xE1 na \xFAltima vers\xE3o.");
  $("btnAtualizar").textContent = tem ? t("Atualizar agora") : t("Verificar atualiza\xE7\xE3o");
  const ul = $("atuNovidades");
  ul.innerHTML = "";
  ul.hidden = !(tem && novidades.length);
  if (tem) for (const n of novidades) {
    const li = document.createElement("li");
    li.textContent = n;
    ul.appendChild(li);
  }
}
async function verificarAtualizacao() {
  try {
    const r = await fetch(API + "/api/health", { cache: "no-store" });
    const h = await r.json(), sv = +h.versao || 0;
    const nova = sv > VERSAO || sv === VERSAO && !!h.build && !!MEU_BUILD && h.build !== MEU_BUILD;
    if (nova) {
      versaoNova = sv;
      buildNovo = h.build || "";
      novidades = Array.isArray(h.novidades) ? h.novidades.slice(0, 6).map((x) => String(x).slice(0, 120)) : [];
      mostrarAtualizacao("nova");
      return "nova";
    }
    versaoNova = 0;
    buildNovo = "";
    novidades = [];
    mostrarAtualizacao("ok");
    return "ok";
  } catch {
    mostrarAtualizacao("erro");
    return "erro";
  }
}
async function atualizarApp() {
  if (W.running) return toast(t("Termine o treino antes de atualizar."));
  toast(t("Atualizando\u2026"));
  try {
    sessionStorage.setItem("rj.esperaBuild", buildNovo || "");
    sessionStorage.setItem("rj.esperaVersao", String(versaoNova || ""));
  } catch {
  }
  try {
    for (const reg of await navigator.serviceWorker?.getRegistrations?.() || []) await reg.unregister();
  } catch {
  }
  try {
    for (const k of await caches.keys()) await caches.delete(k);
  } catch {
  }
  location.replace("/?u=" + Date.now());
}
(function conferirAtualizacao() {
  try {
    if (/[?&]u=\d+/.test(location.search)) window.history.replaceState(null, "", location.pathname);
  } catch {
  }
  let build = "", versao = "";
  try {
    build = sessionStorage.getItem("rj.esperaBuild") || "";
    versao = sessionStorage.getItem("rj.esperaVersao") || "";
    sessionStorage.removeItem("rj.esperaBuild");
    sessionStorage.removeItem("rj.esperaVersao");
  } catch {
  }
  if (!build && !versao) return;
  setTimeout(() => {
    const ok = build && MEU_BUILD ? build === MEU_BUILD : +versao ? VERSAO >= +versao : true;
    toast(ok ? tt`Atualizado! Voc\xEA est\xE1 na vers\xE3o ${VERSAO}.` : t("A vers\xE3o nova ainda n\xE3o chegou neste aparelho. Feche o app por completo e abra de novo."));
  }, 1800);
})();
$("btnAtualizar").addEventListener("click", async () => {
  if (versaoNova) return atualizarApp();
  mostrarAtualizacao("verificando");
  const r = await verificarAtualizacao();
  if (r === "ok") toast(t("Voc\xEA j\xE1 est\xE1 na \xFAltima vers\xE3o."));
});
$("avisoAtuBtn").addEventListener("click", atualizarApp);
mostrarAtualizacao("verificando");
verificarAtualizacao();
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && !W.running) verificarAtualizacao();
});
setInterval(() => {
  if (!document.hidden && !W.running) verificarAtualizacao();
}, 10 * 60 * 1e3);
window.__rjPronto = true;
if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {
}));

