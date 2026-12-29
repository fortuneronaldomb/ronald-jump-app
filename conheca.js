// Página de venda: liga os botões ao checkout da Hotmart e mostra o passo a passo do aparelho da pessoa.
(function () {
  var ua = navigator.userAgent || '', ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  function escolher(qual) {
    var abas = document.querySelectorAll('[data-aba]');
    for (var i = 0; i < abas.length; i++) {
      var on = abas[i].getAttribute('data-aba') === qual;
      abas[i].setAttribute('aria-selected', on ? 'true' : 'false');
      var painel = document.getElementById('p-' + abas[i].getAttribute('data-aba'));
      if (painel) painel.hidden = !on;
    }
  }
  var botoes = document.querySelectorAll('[data-aba]');
  for (var i = 0; i < botoes.length; i++) botoes[i].addEventListener('click', function () { escolher(this.getAttribute('data-aba')); });
  if (botoes.length) escolher(ios ? 'iphone' : 'android');
  // Cada plano (mensal, anual) recebe o link e o preço configurados no servidor. Plano sem link some da página.
  fetch('/api/health', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (h) {
    var planos = (h && Array.isArray(h.planos)) ? h.planos : [], porId = {};
    for (var i = 0; i < planos.length; i++) if (/^https:\/\//.test(planos[i].url || '')) porId[planos[i].id] = planos[i];
    var cartoes = document.querySelectorAll('[data-plano]');
    for (var j = 0; j < cartoes.length; j++) {
      var p = porId[cartoes[j].getAttribute('data-plano')];
      if (!p) { if (planos.length) cartoes[j].hidden = true; continue; }
      var a = cartoes[j].querySelector('a.comprar'); if (a) a.href = p.url;
      var v = cartoes[j].querySelector('.preco-valor'), per = cartoes[j].querySelector('.preco-periodo');
      if (v && p.preco) { v.textContent = p.preco; v.hidden = false; if (per) per.hidden = false; }
    }
    if (!planos.length && /^https:\/\//.test((h && h.comprarUrl) || '')) { // só um link configurado (COMPRAR_URL)
      var ls = document.querySelectorAll('a.comprar');
      for (var k = 0; k < ls.length; k++) ls[k].href = h.comprarUrl;
    }
  }).catch(function () {});
})();
