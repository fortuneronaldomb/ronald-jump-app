import { t } from "./i18n.js";
import qrcode_default from "qrcode-generator";

function detectar(ua = "", { standalone = false, maxTouch = 0, platform = "" } = {}) {
  const ios = /iphone|ipad|ipod/i.test(ua) || platform === "MacIntel" && maxTouch > 1;
  const android = /android/i.test(ua);
  const dentroDeApp = /Instagram|FBAN|FBAV|FB_IAB|Snapchat|TikTok|MicroMessenger|Line\//i.test(ua);
  const edge = /edg(?:e|a|ios)?\//i.test(ua), opera = /opr\/|opios/i.test(ua), firefox = /firefox|fxios/i.test(ua);
  const chrome = /chrome|crios|chromium/i.test(ua) && !edge && !opera && !firefox;
  const safari = /safari/i.test(ua) && !/chrome|crios|fxios|edgios|edg\/|opios|opr\/|android|gsa\//i.test(ua);
  const ipad = /ipad/i.test(ua) || platform === "MacIntel" && maxTouch > 1, samsung = /SamsungBrowser/i.test(ua);
  return { ios, ipad, samsung, android, desktop: !ios && !android, movel: ios || android, dentroDeApp, edge, firefox, chrome, safari, standalone };
}
function guiaPara(inf, { pronto = false } = {}) {
  if (inf.standalone) return null;
  if (inf.dentroDeApp) return {
    tipo: "guia",
    titulo: t("Abra no navegador"),
    copiar: true,
    qr: false,
    passos: [t("Toque em <b>\u22EF</b> (ou <b>\u22EE</b>) no canto da tela."), inf.ios ? t("Escolha <b>Abrir no Safari</b>.") : t("Escolha <b>Abrir no Chrome</b> (ou <b>Abrir no navegador</b>)."), t("L\xE1, toque em <b>Transformar em app</b> de novo.")]
  };
  if (pronto) return { tipo: "nativo", titulo: t("Instalando\u2026"), passos: [], copiar: false, qr: inf.desktop };
  if (inf.ios && inf.safari) return {
    tipo: "guia",
    titulo: t("Adicionar \xE0 tela inicial"),
    abrirCompartilhar: true,
    seta: inf.ipad ? "cima-direita" : "baixo",
    legenda: t("Toque em Compartilhar"),
    copiar: false,
    qr: false,
    passos: [t("Toque no bot\xE3o <b>Compartilhar</b> (o quadrado com uma seta para cima)."), t("Role a lista e toque em <b>Adicionar \xE0 Tela de In\xEDcio</b>."), t("Toque em <b>Adicionar</b>."), t("Abra o <b>Ronald Jump</b> pelo \xEDcone na tela inicial.")]
  };
  if (inf.ios) return {
    tipo: "guia",
    titulo: t("Adicionar \xE0 tela inicial"),
    seta: "cima-direita",
    legenda: t("Toque em Compartilhar"),
    copiar: true,
    qr: false,
    passos: [t("Toque no bot\xE3o <b>Compartilhar</b> (quadrado com uma seta) na barra de endere\xE7o, no alto da tela."), t("Escolha <b>Adicionar \xE0 Tela de In\xEDcio</b> e toque em <b>Adicionar</b>."), t("Se essa op\xE7\xE3o n\xE3o aparecer neste navegador, abra o link no <b>Safari</b> (use <b>Copiar link</b>) e repita."), t("Abra o <b>Ronald Jump</b> pelo \xEDcone na tela inicial.")]
  };
  if (inf.android) return {
    tipo: "guia",
    titulo: t("Adicionar \xE0 tela inicial"),
    seta: inf.samsung ? "baixo-direita" : "cima-direita",
    legenda: inf.samsung ? t("Toque no menu \u2261") : t("Toque no menu \u22EE"),
    copiar: false,
    qr: false,
    passos: [inf.samsung ? t("Toque no menu <b>\u2261</b>, no canto de baixo da tela.") : t("Toque no menu <b>\u22EE</b> (tr\xEAs pontinhos), no canto de cima da tela."), inf.samsung ? t("Escolha <b>Adicionar p\xE1gina a</b> e depois <b>Tela inicial</b>.") : t("Escolha <b>Adicionar \xE0 tela inicial</b> (ou <b>Instalar app</b>)."), t("Confirme em <b>Adicionar</b>."), t("Abra o <b>Ronald Jump</b> pelo \xEDcone na tela inicial.")]
  };
  const passos = inf.chrome || inf.edge ? [t("Na barra de endere\xE7o, clique no \xEDcone de <b>instalar</b> (um monitor com uma seta)."), inf.edge ? t("Ou abra o menu <b>\u22EF</b>, escolha <b>Aplicativos</b> e depois <b>Instalar este site como um aplicativo</b>.") : t("Ou abra o menu <b>\u22EE</b> e escolha <b>Instalar Ronald Jump</b>.")] : inf.safari ? [t("No menu <b>Arquivo</b>, escolha <b>Adicionar ao Dock</b>.")] : [t("Este navegador n\xE3o instala sites como app no computador. Use o <b>Chrome</b> ou o <b>Edge</b>, ou instale pelo celular (c\xF3digo ao lado).")];
  return { tipo: "guia", titulo: t("Instalar no computador ou no celular"), passos, copiar: true, qr: true };
}
function qrSvg(texto) {
  const q = qrcode_default(0, "M");
  q.addData(texto);
  q.make();
  const n = q.getModuleCount(), m = 4;
  let d = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + m} ${r + m}h1v1h-1z`;
  const t = n + 2 * m;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${t} ${t}" shape-rendering="crispEdges" role="img" aria-label="C\xF3digo QR para abrir o Ronald Jump no celular"><rect width="${t}" height="${t}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}
var promptEvt = null;
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    promptEvt = e;
    window.dispatchEvent(new Event("rj-instalavel"));
  });
  window.addEventListener("appinstalled", () => {
    promptEvt = null;
    window.dispatchEvent(new Event("rj-instalado"));
  });
}
var infoAtual = () => detectar(navigator.userAgent, {
  standalone: !!(window.matchMedia && matchMedia("(display-mode: standalone)").matches || navigator.standalone),
  maxTouch: navigator.maxTouchPoints || 0,
  platform: navigator.platform || ""
});
var jaInstalado = () => infoAtual().standalone;
function mostrarSeta(pos, legenda) {
  if (typeof document === "undefined" || !pos) return;
  document.getElementById("rj-seta")?.remove();
  const o = document.createElement("div");
  o.id = "rj-seta";
  o.setAttribute("role", "presentation");
  o.style.cssText = "position:fixed;inset:0;z-index:99990;background:rgba(0,0,0,.55);cursor:pointer;-webkit-tap-highlight-color:transparent";
  const cima = pos.startsWith("cima"), dir = pos.endsWith("direita");
  const caixa = document.createElement("div");
  caixa.style.cssText = `position:absolute;${cima ? "top:108px" : "bottom:128px"};${dir ? "right:16px" : "left:50%;transform:translateX(-50%)"};max-width:78vw;background:#e8c231;color:#0a0a0a;font:700 18px/1.25 system-ui,sans-serif;padding:12px 16px;border-radius:14px;text-align:center;box-shadow:0 8px 28px #000a`;
  caixa.textContent = legenda || t("Toque aqui");
  const peq = document.createElement("div");
  peq.textContent = t("(toque na tela para fechar)");
  peq.style.cssText = "font:400 13px system-ui,sans-serif;margin-top:4px;opacity:.75";
  caixa.appendChild(peq);
  o.appendChild(caixa);
  const seta = document.createElement("div");
  seta.innerHTML = `<svg width="64" height="64" viewBox="0 0 24 24" fill="#e8c231" aria-hidden="true"><path d="${cima ? "M12 3 3 14h6v7h6v-7h6z" : "M12 21 21 10h-6V3H9v7H3z"}"/></svg>`;
  seta.style.cssText = `position:absolute;${cima ? "top:36px" : "bottom:56px"};${dir ? "right:" + (pos === "baixo-direita" ? "22px" : "14px") : "left:50%;margin-left:-32px"};filter:drop-shadow(0 4px 10px #000)`;
  o.appendChild(seta);
  document.body.appendChild(o);
  try {
    seta.animate([{ transform: "translateY(0)" }, { transform: `translateY(${cima ? -16 : 16}px)` }], { duration: 650, iterations: Infinity, direction: "alternate", easing: "ease-in-out" });
  } catch {
  }
  const sumir = () => {
    o.remove();
    clearTimeout(t);
  };
  const t = setTimeout(sumir, 9e3);
  o.addEventListener("click", sumir);
}
async function instalarAgora(link) {
  const inf = infoAtual(), guia = guiaPara(inf, { pronto: !!promptEvt });
  if (!guia) return null;
  if (guia.tipo === "nativo") {
    try {
      promptEvt.prompt();
      await promptEvt.userChoice;
    } catch {
    }
    promptEvt = null;
    return guia.qr ? { ...guia, titulo: t("Quer instalar tamb\xE9m no celular?"), passos: [t("Abra a c\xE2mera do celular e aponte para o c\xF3digo.")], copiar: true } : { ...guia, feito: true };
  }
  if (guia.abrirCompartilhar && navigator.share) {
    try {
      navigator.share({ title: "Ronald Jump", text: t("Adicione o Ronald Jump \xE0 tela inicial"), url: link }).catch(() => {
      });
    } catch {
    }
  } else if (guia.seta) mostrarSeta(guia.seta, guia.legenda);
  return guia;
}
function renderGuia(el, guia, link) {
  el.innerHTML = "";
  const h = document.createElement("h2");
  h.textContent = guia.titulo;
  el.appendChild(h);
  if (guia.passos.length) {
    const ol = document.createElement("ol");
    guia.passos.forEach((p) => {
      const li = document.createElement("li");
      li.innerHTML = p;
      ol.appendChild(li);
    });
    el.appendChild(ol);
  }
  if (guia.qr) {
    const w = document.createElement("div");
    w.className = "ig-qr";
    w.innerHTML = qrSvg(link);
    const s = document.createElement("small");
    s.textContent = t("Aponte a c\xE2mera do celular para o c\xF3digo");
    w.appendChild(s);
    el.appendChild(w);
  }
  if (guia.abrirCompartilhar && typeof navigator !== "undefined" && navigator.share) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "ig-copiar";
    b.textContent = t("Abrir o menu Compartilhar");
    b.onclick = () => {
      try {
        navigator.share({ title: "Ronald Jump", text: t("Adicione o Ronald Jump \xE0 tela inicial"), url: link }).catch(() => {
        });
      } catch {
      }
    };
    el.appendChild(b);
  }
  if (guia.copiar) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "ig-copiar";
    b.textContent = t("Copiar link");
    b.onclick = () => {
      const ok = () => {
        b.textContent = t("Link copiado!");
      };
      try {
        navigator.clipboard.writeText(link).then(ok, () => prompt(t("Copie o link:"), link));
      } catch {
        prompt(t("Copie o link:"), link);
      }
    };
    el.appendChild(b);
  }
}

export { detectar, guiaPara, qrSvg, promptEvt, infoAtual, jaInstalado, mostrarSeta, instalarAgora, renderGuia };
