// Ronald Jump, app das lojas: liga o treino ao Apple Saúde (iPhone) / Health Connect (Android)
// e manda a contagem ao vivo para o relógio (Apple Watch / Wear OS).
// Este arquivo só existe no app das lojas (o montar-www.mjs copia e liga). No site ele não roda.
(function () {
  "use strict";
  var C = window.Capacitor;
  if (!C || typeof C.nativePromise !== "function") return; // fora do app nativo: não faz nada

  var plat = (C.getPlatform && C.getPlatform()) || (window.androidBridge ? "android" : "ios");
  var ios = plat === "ios";
  var NOME = ios ? "Apple Saúde" : "Health Connect";
  var CHAVE = "rj.saude";
  var ligado = false;
  try { ligado = localStorage.getItem(CHAVE) === "1"; } catch (e) {}

  function chamar(metodo, dados) {
    try { return Promise.resolve(C.nativePromise("RJSaude", metodo, dados || {})); }
    catch (e) { return Promise.reject(e); }
  }
  function guardar(v) {
    ligado = v;
    try { localStorage.setItem(CHAVE, v ? "1" : "0"); } catch (e) {}
  }

  // ---------- contagem ao vivo para o relógio ----------
  var ultimo = { p: -1, s: -1, k: 0 };
  function enviar(estado, p, s, k, forte) {
    chamar("aoVivo", { estado: estado, pulos: p, segundos: s, kcal: Math.round(k * 10) / 10, forte: !!forte }).catch(function () {});
  }

  window.RJSaude = {
    // o treino abriu (câmera ligando)
    inicio: function () {
      ultimo = { p: 0, s: 0, k: 0 };
      enviar("treinando", 0, 0, 0, true);
    },
    // chamado a cada quadro da câmera; só manda quando muda o número de pulos ou o segundo
    aoVivo: function (pulos, segundos, kcal) {
      var s = Math.floor(segundos || 0);
      if (pulos === ultimo.p && s === ultimo.s) return;
      ultimo = { p: pulos, s: s, k: kcal || 0 };
      enviar("treinando", pulos, s, kcal || 0, false);
    },
    // o treino fechou (terminou, cancelou ou bateu a meta)
    fim: function () {
      if (ultimo.p < 0) return;
      enviar("parado", ultimo.p, ultimo.s, ultimo.k, true);
      ultimo = { p: -1, s: -1, k: 0 };
    },
    // treino salvo no histórico do app: grava também no Apple Saúde / Health Connect, se ativado
    treinoFeito: function (itens) {
      if (!ligado || !itens) return;
      [].concat(itens).forEach(function (item) {
        if (item && !item.ex && item.jumps > 0 && item.secs > 0) salvar(item);
      });
    }
  };

  function salvar(item) {
      var fim = item.t || Date.now();
      chamar("salvarTreino", { inicio: fim - item.secs * 1000, fim: fim, pulos: item.jumps, kcal: item.kcal })
        .catch(function (e) {
          var msg = (e && e.message) || "";
          if (/permiss/i.test(msg)) { guardar(false); marcar(false); aviso("Sem permissão no " + NOME + ". Ative de novo para voltar a salvar."); }
          else if (window.console) console.warn("RJSaude:", msg);
        });
  }

  // ---------- opção no Perfil ----------
  var chave, aviso_;
  function marcar(v) { if (chave) chave.checked = v; }
  function aviso(t) { if (aviso_) { aviso_.textContent = t; aviso_.hidden = !t; } }

  function montarPerfil() {
    chave = document.getElementById("pSaude");
    aviso_ = document.getElementById("pSaudeMsg");
    var rotulo = document.getElementById("pSaudeTxt");
    var relogio = document.getElementById("pRelogio");
    if (!chave) return;
    if (rotulo) rotulo.textContent = "Salvar meus treinos no " + NOME;
    if (relogio) relogio.textContent = ios
      ? "⌚ Tem Apple Watch? Abra o Ronald Jump no relógio antes de pular e acompanhe a contagem no pulso."
      : "⌚ Tem relógio Wear OS (Galaxy Watch, Pixel Watch)? Abra o Ronald Jump no relógio antes de pular e acompanhe a contagem no pulso.";
    if (relogio) relogio.hidden = false;
    marcar(ligado);

    chamar("estado").then(function (e) {
      if (e.saude === "indisponivel") { guardar(false); return; } // ex.: iPad ou Android sem Health Connect
      document.getElementById("pSaudeLbl").hidden = false;
      if (ligado && !e.permitido) { guardar(false); marcar(false); aviso("A permissão do " + NOME + " foi retirada. Ative de novo se quiser."); }
    }).catch(function () {});

    chave.addEventListener("change", function () {
      aviso("");
      if (!chave.checked) {
        guardar(false);
        aviso(ios
          ? "Desligado. Para apagar treinos já salvos ou mudar permissões, use o app Saúde."
          : "Desligado. Para apagar treinos já salvos ou mudar permissões, use o app Health Connect.");
        return;
      }
      chave.disabled = true;
      chamar("pedirPermissao").then(function (r) {
        chave.disabled = false;
        if (r && r.permitido) { guardar(true); marcar(true); aviso("Pronto! Os próximos treinos vão aparecer no " + NOME + "."); return; }
        guardar(false); marcar(false);
        if (r && r.motivo === "instalar") aviso("Instale ou atualize o app Health Connect na Play Store e ative de novo.");
        else if (ios) aviso("Sem permissão. Abra o app Saúde > seu perfil > Apps > Ronald Jump e libere Exercícios.");
        else aviso("Sem permissão. Toque de novo e libere Exercício no Health Connect.");
      }).catch(function () {
        chave.disabled = false; guardar(false); marcar(false);
        aviso("Não foi possível ligar agora. Tente de novo.");
      });
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", montarPerfil);
  else montarPerfil();
})();
