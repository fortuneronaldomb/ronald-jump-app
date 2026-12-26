import { t, traduzirPagina } from "./i18n.js";
traduzirPagina();
import { infoAtual, jaInstalado, instalarAgora, renderGuia } from "./instalar.js";

(function() {
  var $ = function(id) {
    return document.getElementById(id);
  };
  var API = window.RJ_API_BASE || "";
  var modo = "login";
  var contratoVersao = ""; // vem do servidor (/api/health): é a versão do texto que o link abre
  var PAISES = { BR: "Brasil", PT: "Portugal", US: t("Estados Unidos"), AR: "Argentina", UY: "Uruguai", PY: "Paraguai", CL: "Chile", CO: t("Col\xF4mbia"), MX: t("M\xE9xico"), ES: "Espanha", IT: t("It\xE1lia"), FR: t("Fran\xE7a"), DE: "Alemanha", GB: t("Reino Unido"), JP: t("Jap\xE3o"), AO: "Angola", MZ: t("Mo\xE7ambique") };
  function flag(c) {
    try {
      return String.fromCodePoint.apply(null, c.split("").map(function(x) {
        return 127397 + x.charCodeAt(0);
      }));
    } catch (e) {
      return "";
    }
  }
  var hashM = /^#(redefinir|confirmar)=([a-f0-9]{64})$/.exec(location.hash || ""), linkEmail = hashM ? { tipo: hashM[1], codigo: hashM[2] } : null;
  if (hashM) {
    try {
      history.replaceState(null, "", location.pathname);
    } catch (e) {
    }
  }
  window.addEventListener("hashchange", function() {
    if (/^#(redefinir|confirmar)=/.test(location.hash)) location.reload();
  });
  try {
    if (!linkEmail && JSON.parse(localStorage.getItem("rj.token"))) {
      location.replace("/");
      return;
    }
  } catch (e) {
  }
  var sel = $("pais");
  sel.innerHTML = "";
  Object.keys(PAISES).forEach(function(c) {
    var o = document.createElement("option");
    o.value = c;
    o.textContent = flag(c) + " " + PAISES[c];
    sel.appendChild(o);
  });
  function erro(t) {
    $("erro").textContent = t || "";
  }
  function setModo(m) {
    modo = m;
    erro("");
    $("tLogin").className = m === "login" ? "on" : "";
    $("tReg").className = m === "reg" ? "on" : "";
    $("tLogin").setAttribute("aria-selected", m === "login");
    $("tReg").setAttribute("aria-selected", m === "reg");
    Array.prototype.forEach.call(document.querySelectorAll("[data-reg]"), function(el) {
      el.hidden = m !== "reg";
    });
    $("go").textContent = m === "login" ? t("Entrar") : t("Criar conta");
    $("senha").autocomplete = m === "login" ? "current-password" : "new-password";
    $("senha").placeholder = m === "login" ? t("Sua senha") : t("Crie uma senha");
    regras();
  }
  $("tLogin").addEventListener("click", function() {
    setModo("login");
  });
  $("tReg").addEventListener("click", function() {
    setModo("reg");
  });
  function checaSenha(pw) {
    var seq = /(0123|1234|2345|3456|4567|5678|6789|abcd|qwer)/i.test(pw) || /(.)\1{3,}/.test(pw);
    return { r1: pw.length >= 8 && pw.length <= 128, r2: /[A-Za-z]/.test(pw) && /[0-9]/.test(pw), r3: pw.length > 0 && !seq };
  }
  function regras() {
    var c = checaSenha($("senha").value);
    ["r1", "r2", "r3"].forEach(function(k) {
      $(k).className = c[k] ? "ok" : "";
    });
  }
  $("senha").addEventListener("input", regras);
  $("okPeso").addEventListener("change", function() {
    $("kgLbl").hidden = !$("okPeso").checked;
  });
  $("f").addEventListener("submit", function(ev) {
    ev.preventDefault();
    erro("");
    var email = $("email").value.trim(), senha = $("senha").value;
    if (!email || !senha) return erro(t("Preencha o e-mail e a senha."));
    var body = { email, password: senha };
    if (modo === "reg") {
      body.name = $("nome").value.trim();
      body.country = $("pais").value;
      body.aceite = { versao: contratoVersao, maior18: $("ok18").checked, contrato: $("ok").checked, peso: $("okPeso").checked, ranking: $("okRank").checked };
      body.kg = body.aceite.peso ? Number(String($("kg").value).replace(",", ".")) : null;
      if (!body.name) return erro(t("Escolha um nome para o ranking."));
      var c = checaSenha(senha);
      if (!(c.r1 && c.r2 && c.r3)) return erro(t("A senha precisa seguir as tr\xEAs regras da lista."));
      if (body.aceite.peso && !(body.kg >= 30 && body.kg <= 250)) return erro(t("O peso deve estar entre 30 e 250 kg."));
      if (!body.aceite.maior18 || !body.aceite.contrato) return erro(t("Para continuar, confirme que tem 18 anos ou mais e aceite o contrato."));
    }
    $("go").disabled = true;
    $("go").textContent = t("Aguarde\u2026");
    fetch(API + (modo === "reg" ? "/api/register" : "/api/login"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then(function(r) {
      return r.json().catch(function() {
        return {};
      }).then(function(d) {
        if (d && typeof d.erro === "string") d.erro = t(d.erro);
        return { ok: r.ok, d };
      });
    }).then(function(res) {
      if (!res.ok) {
        erro(res.d.erro || t("N\xE3o foi poss\xEDvel continuar. Tente de novo."));
        return;
      }
      localStorage.setItem("rj.token", JSON.stringify(res.d.token));
      localStorage.setItem("rj.user", JSON.stringify(res.d.user));
      localStorage.removeItem("rj.guest");
      location.replace("/");
    }).catch(function() {
      erro(t("Sem conex\xE3o com o servidor. Confira a internet e tente de novo."));
    }).then(function() {
      $("go").disabled = false;
      $("go").textContent = modo === "login" ? t("Entrar") : t("Criar conta");
    });
  });
  $("semConta").addEventListener("click", function() {
    localStorage.setItem("rj.guest", "true");
    location.replace("/");
  });
  var link = location.origin + "/entrar.html";
  var inf = infoAtual(), dispensado = false;
  try {
    dispensado = sessionStorage.getItem("rj.ctaFechado") === "1";
  } catch (e) {
  }
  $("copiarAviso").addEventListener("click", function() {
    var b = $("copiarAviso");
    try {
      navigator.clipboard.writeText(link).then(function() {
        b.textContent = t("Link copiado!");
      }, function() {
        prompt(t("Copie o link:"), link);
      });
    } catch (e) {
      prompt(t("Copie o link:"), link);
    }
  });
  function mostrarCta() {
    if (!jaInstalado() && !dispensado) $("cta").hidden = false;
  }
  if (!inf.standalone) {
    if (inf.dentroDeApp) $("avisoApp").hidden = false;
    mostrarCta();
    if (inf.desktop) $("ctaTxt").textContent = t("Instale no computador ou use no celular com um c\xF3digo QR.");
  }
  $("btnApp").addEventListener("click", function() {
    instalarAgora(link).then(function(g) {
      if (!g) return;
      if (g.feito) {
        $("cta").hidden = true;
        return;
      }
      renderGuia($("guia"), g, link);
      $("guia").hidden = false;
      try {
        $("guia").scrollIntoView({ behavior: "smooth", block: "nearest" });
      } catch (e) {
      }
    });
  });
  $("ctaFechar").addEventListener("click", function() {
    $("cta").hidden = true;
    try {
      sessionStorage.setItem("rj.ctaFechado", "1");
    } catch (e) {
    }
  });
  window.addEventListener("rj-instalado", function() {
    $("cta").hidden = true;
    $("guia").hidden = true;
  });
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(function() {
  });
  fetch("/api/health", { cache: "no-store" }).then(function(r) {
    return r.json();
  }).then(function(h) {
    if (h && h.duravel === false) $("avisoDados").hidden = false;
    if (h && h.contrato) contratoVersao = h.contrato;
    if (h && h.email) $("esqueciLink").hidden = false;
    if (h && h.cobranca) {
      semContaOff = true;
      $("areaSemConta").hidden = true;
      localStorage.removeItem("rj.guest");
    }
  }).catch(function() {
  });
  setModo("login");
  var semContaOff = false;
  function painel(nome) {
    $("areaLogin").hidden = !!nome;
    $("areaSemConta").hidden = !!nome || semContaOff;
    if (nome) {
      $("cta").hidden = true;
      $("guia").hidden = true;
    }
    $("pEsqueci").hidden = nome !== "esqueci";
    $("pNova").hidden = nome !== "nova";
    $("pConf").hidden = nome !== "conf";
  }
  function postar(rota, body) {
    return fetch(API + rota, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then(function(r) {
      return r.json().catch(function() {
        return {};
      }).then(function(d) {
        if (d && typeof d.erro === "string") d.erro = t(d.erro);
        return { ok: r.ok, d };
      });
    });
  }
  $("esqueciLink").addEventListener("click", function() {
    $("eEmail").value = $("email").value.trim();
    $("eMsg").textContent = "";
    painel("esqueci");
    $("eEmail").focus();
  });
  $("eVoltar").addEventListener("click", function() {
    painel("");
  });
  $("fEsqueci").addEventListener("submit", function(ev) {
    ev.preventDefault();
    var email = $("eEmail").value.trim(), msg = $("eMsg");
    msg.className = "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      msg.textContent = t("Digite um e-mail v\xE1lido.");
      return;
    }
    $("eGo").disabled = true;
    $("eGo").textContent = t("Enviando\u2026");
    postar("/api/senha/esqueci", { email }).then(function(res) {
      if (!res.ok) {
        msg.textContent = res.d.erro || t("N\xE3o foi poss\xEDvel enviar agora.");
        return;
      }
      msg.className = "okmsg";
      msg.textContent = t("Pronto! Se existir uma conta com esse e-mail, o link chega em instantes. Confira tamb\xE9m o spam.");
    }).catch(function() {
      msg.textContent = t("Sem conex\xE3o. Confira a internet e tente de novo.");
    }).then(function() {
      $("eGo").disabled = false;
      $("eGo").textContent = t("Enviar link");
    });
  });
  function regrasNova() {
    var c = checaSenha($("nSenha").value);
    $("n1").className = c.r1 ? "ok" : "";
    $("n2").className = c.r2 ? "ok" : "";
    $("n3").className = c.r3 ? "ok" : "";
    return c.r1 && c.r2 && c.r3;
  }
  $("nSenha").addEventListener("input", regrasNova);
  $("fNova").addEventListener("submit", function(ev) {
    ev.preventDefault();
    $("nMsg").textContent = "";
    if (!regrasNova()) {
      $("nMsg").textContent = t("A senha precisa seguir as tr\xEAs regras da lista.");
      return;
    }
    $("nGo").disabled = true;
    $("nGo").textContent = t("Salvando\u2026");
    postar("/api/senha/redefinir", { codigo: linkEmail && linkEmail.codigo, novaSenha: $("nSenha").value }).then(function(res) {
      if (!res.ok) {
        $("nMsg").textContent = res.d.erro || t("N\xE3o foi poss\xEDvel salvar agora.");
        return;
      }
      localStorage.setItem("rj.token", JSON.stringify(res.d.token));
      localStorage.setItem("rj.user", JSON.stringify(res.d.user));
      localStorage.removeItem("rj.guest");
      location.replace("/");
    }).catch(function() {
      $("nMsg").textContent = t("Sem conex\xE3o. Confira a internet e tente de novo.");
    }).then(function() {
      $("nGo").disabled = false;
      $("nGo").textContent = t("Salvar e entrar");
    });
  });
  if (linkEmail && linkEmail.tipo === "redefinir") {
    painel("nova");
    regrasNova();
  }
  if (linkEmail && linkEmail.tipo === "confirmar") {
    painel("conf");
    postar("/api/email/confirmar", { codigo: linkEmail.codigo }).then(function(res) {
      $("cMsg").className = res.ok ? "okmsg" : "";
      $("cMsg").textContent = res.ok ? t("\u2713 E-mail confirmado! Sua conta est\xE1 mais protegida.") : res.d.erro || t("N\xE3o foi poss\xEDvel confirmar agora.");
      if (res.ok) {
        try {
          var u = JSON.parse(localStorage.getItem("rj.user"));
          if (u) {
            u.emailOk = true;
            localStorage.setItem("rj.user", JSON.stringify(u));
          }
        } catch (e) {
        }
      }
      $("cGo").hidden = false;
      $("cGo").textContent = localStorage.getItem("rj.token") ? t("Abrir o app") : t("Entrar");
      if (!localStorage.getItem("rj.token")) $("cGo").href = "/entrar.html";
    }).catch(function() {
      $("cMsg").textContent = t("Sem conex\xE3o. Abra o link de novo quando estiver com internet.");
    });
  }
})();
