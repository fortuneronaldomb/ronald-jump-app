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
  fetch('/api/health', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (h) {
    if (!h || !/^https:\/\//.test(h.comprarUrl || '')) return;
    var links = document.querySelectorAll('a.comprar');
    for (var j = 0; j < links.length; j++) links[j].href = h.comprarUrl;
  }).catch(function () {});
})();
