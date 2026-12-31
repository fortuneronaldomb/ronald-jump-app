// Lembretes para pular: cartão no Perfil e convite no início. O envio fica no servidor (servidor-lembretes.mjs).
// No app das lojas (Capacitor) o Web Push não existe: o cartão fica escondido.
import { t, tt, LANG } from "./i18n.js";
import { infoAtual } from "./instalar.js";

const CHAVE = "rj.lembrete"; // {pid, ligado, hora, noite, dias, convite}
const PADRAO = { hora: "18:00", noite: "", dias: [0, 1, 2, 3, 4, 5, 6] };
const SIGLAS = ["D", "S", "T", "Q", "Q", "S", "S"], NOMES = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

export function criarLembretes({ $, api, store, toast, instalar, usuario, abrirPerfil }) {
  const loja = !!window.Capacitor || !!window.RJ_API_BASE;
  const suporta = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  let chave = "", ocupado = false;
  let conf = { ...PADRAO, ...store.get(CHAVE, {}) };
  const guardar = (m) => { conf = { ...conf, ...m }; store.set(CHAVE, conf); };
  const meu = () => !!conf.ligado && !!usuario() && conf.pid === usuario().pid;
  const ativo = () => suporta && meu() && Notification.permission === "granted";

  async function registro() { // o ready nunca responde se o service worker não instalou: não deixa a tela esperando para sempre
    if (!await navigator.serviceWorker.getRegistration()) await navigator.serviceWorker.register("/sw.js");
    return Promise.race([navigator.serviceWorker.ready, new Promise((_, no) => setTimeout(() => no(new Error("sw")), 10000))]);
  }
  async function inscricao(criar) {
    const reg = await registro();
    let s = await reg.pushManager.getSubscription();
    const bytes = Uint8Array.from(atob(chave.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
    const k = s && s.options && s.options.applicationServerKey;
    if (k && String(new Uint8Array(k)) !== String(bytes)) { await s.unsubscribe(); s = null; }
    return s || (criar ? reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes }) : null);
  }
  async function enviar(m = {}) { // manda aparelho + horários; só guarda o que o servidor aceitou
    const s = await inscricao(true), j = s.toJSON(), novo = { hora: conf.hora, noite: conf.noite, dias: conf.dias, ...m };
    const r = await api("/api/lembrete", { method: "POST", body: { aparelho: { endpoint: s.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth }, ...novo, fuso: Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Sao_Paulo", lang: LANG } });
    if (!r.ok) throw new Error(r.d.erro || "");
    guardar({ ...novo, ligado: true, pid: usuario().pid });
    return s;
  }
  const falhou = (e) => toast(e && e.message && /\s/.test(e.message) && !/^(Failed|Load|Network|Registration)/i.test(e.message) ? e.message : t("Não deu certo agora. Confira a internet e tente de novo."));

  async function ligar() {
    if (ocupado) return;
    ocupado = true; pintar();
    try {
      const p = await Notification.requestPermission(); // precisa ser a primeira coisa depois do toque, senão o iPhone recusa
      if (p === "granted") { await enviar(); toast(tt`Lembretes ligados: todo dia escolhido, às ${conf.hora}.`); }
      else if (p === "denied") toast(t("As notificações estão bloqueadas neste aparelho."));
    } catch (e) { falhou(e); }
    ocupado = false; pintar();
  }
  async function desligar() {
    if (ocupado) return;
    ocupado = true; pintar();
    try {
      const s = await inscricao(false);
      if (s) {
        const r = await api("/api/lembrete", { method: "DELETE", body: { endpoint: s.endpoint } });
        if (!r.ok) throw new Error(r.d.erro || "");
        await s.unsubscribe();
      }
      guardar({ ligado: false }); toast(t("Lembretes desligados neste aparelho."));
    } catch (e) { falhou(e); }
    ocupado = false; pintar();
  }
  async function mudar(m) {
    if (ocupado) return pintar();
    ocupado = true;
    try { await enviar(m); toast(t("Lembrete salvo.")); } catch (e) { falhou(e); }
    ocupado = false; pintar();
  }

  function pintar() {
    $("lembCard").hidden = $("lembTit").hidden = loja;
    if (loja) return;
    const inf = infoAtual(), on = ativo();
    const precisaInstalar = !suporta && inf.ios && !inf.standalone && !inf.dentroDeApp;
    const bloqueado = suporta && Notification.permission === "denied";
    $("lembOn").checked = on;
    $("lembOn").disabled = ocupado || !suporta || bloqueado;
    $("lembInst").hidden = !precisaInstalar;
    $("lembOpc").hidden = !on;
    $("lembTxt").textContent = precisaInstalar ? t("No iPhone, os lembretes só funcionam com o app na tela inicial. Adicione, abra pelo ícone e ligue aqui.")
      : inf.dentroDeApp ? t("Abra o app no navegador do celular para ligar os lembretes.")
      : !suporta ? t("Este navegador não recebe lembretes. No celular, atualize o sistema ou use o Chrome (Android).")
      : bloqueado ? t("As notificações estão bloqueadas. Libere nos ajustes do celular, em Notificações, e abra o app de novo.")
      : on ? t("Se você já treinou no dia, não mandamos nada.")
      : t("Uma notificação no horário que você escolher. Para isso guardamos o horário, seu fuso e o código de aviso deste aparelho. Desligue quando quiser.");
    $("lembHora").value = conf.hora;
    $("lembNoite").checked = !!conf.noite;
    $("lembNoiteLbl").hidden = !conf.noite;
    if (conf.noite) $("lembNoiteHora").value = conf.noite;
    document.querySelectorAll("#lembDias button").forEach((b) => b.setAttribute("aria-pressed", String(conf.dias.includes(+b.dataset.d))));
    convite();
  }
  let treinos = 0;
  function convite(n = treinos) { // só depois do primeiro treino, só se der para ligar agora, e some por 60 dias se a pessoa fechar
    treinos = n;
    $("lembConv").hidden = loja || !suporta || !chave || !usuario() || !n || meu() || Notification.permission === "denied" || !$("ctaApp").hidden || Date.now() - (conf.convite || 0) < 60 * 864e5;
  }

  $("lembDias").innerHTML = SIGLAS.map((s, i) => `<button type="button" data-d="${i}" aria-pressed="true" aria-label="${t(NOMES[i])}">${LANG === "en" ? "SMTWTFS"[i] : s}</button>`).join("");
  $("lembOn").addEventListener("change", (e) => (e.target.checked ? ligar() : desligar()));
  $("lembHora").addEventListener("change", (e) => (e.target.value ? mudar({ hora: e.target.value.slice(0, 5) }) : pintar()));
  $("lembNoite").addEventListener("change", (e) => mudar({ noite: e.target.checked ? (["20:30", "21:30", "22:30"].find((h) => h > conf.hora) || "23:30") : "" }));
  $("lembNoiteHora").addEventListener("change", (e) => (e.target.value ? mudar({ noite: e.target.value.slice(0, 5) }) : pintar()));
  $("lembDias").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const d = +b.dataset.d, dias = conf.dias.includes(d) ? conf.dias.filter((x) => x !== d) : [...conf.dias, d].sort();
    if (!dias.length) return toast(t("Deixe pelo menos um dia. Para parar tudo, desligue os lembretes."));
    mudar({ dias });
  });
  $("lembTeste").addEventListener("click", async () => {
    if (ocupado) return;
    ocupado = true; $("lembTeste").disabled = true;
    try {
      const s = await inscricao(true), r = await api("/api/lembrete/teste", { method: "POST", body: { endpoint: s.endpoint } });
      if (!r.ok) throw new Error(r.d.erro || "");
      toast(t("Aviso enviado. Ele chega em alguns segundos."));
    } catch (e) { falhou(e); }
    ocupado = false; $("lembTeste").disabled = false;
  });
  $("lembInst").addEventListener("click", instalar);
  $("lembConvX").addEventListener("click", () => { guardar({ convite: Date.now() }); convite(); });
  $("lembConvBtn").addEventListener("click", async () => { guardar({ convite: Date.now() }); await ligar(); if (ativo()) { abrirPerfil(); $("lembTit").scrollIntoView(); } });
  pintar();

  return {
    pintar, convite,
    // Ao abrir o app: a atualização de versão recria o service worker e o código do aparelho muda; aqui ele é mandado de novo.
    async sincronizar(d) {
      if (loja || !d || !d.chave) return;
      chave = d.chave;
      if (d.config && (meu() || conf.pid !== usuario().pid)) guardar({ ...d.config, ...(conf.pid === usuario().pid ? {} : { ligado: false, pid: usuario().pid }) }); // horário mudado em outro aparelho
      pintar();
      try {
        if (ativo()) await enviar();
        else if (suporta && !meu()) { const reg = await navigator.serviceWorker.getRegistration(), s = reg && await reg.pushManager.getSubscription(); if (s) await s.unsubscribe(); } // aparelho era de outra conta
      } catch {}
      pintar();
    },
  };
}
