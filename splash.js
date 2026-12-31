// Abertura animada: o logo cai e pula com a corda, e aparece "Vamos pular!" (celular em português) ou "Let's jump!" (outros idiomas).
// Aparece uma vez cada vez que o app é aberto (por sessão). Botão Pular/Skip no canto.
(function () {
  try { if (sessionStorage.getItem('rj.abertura') === '1') return; } catch (e) {}
  var lg = ''; try { lg = new URLSearchParams(location.search).get('lang') || localStorage.getItem('rj.lang') || ''; } catch (e) {}
  var pt = lg === 'pt' || lg === 'en' ? lg === 'pt' : /^pt\b/i.test((navigator.languages && navigator.languages[0]) || navigator.language || 'pt');
  var frase = pt ? 'Vamos pular!' : "Let's jump!";
  var reduz = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var css = '#rjAb{position:fixed;inset:0;z-index:2147483000;display:flex;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 42%,color-mix(in srgb,var(--yellow,#2bd4e0) 16%,var(--ink,#000)) 0,var(--ink,#000) 62%);transition:opacity .45s ease,transform .45s ease;font-family:"DM Sans",system-ui,sans-serif}' +
    '#rjAb.fim{opacity:0;transform:scale(1.08);pointer-events:none}' +
    '#rjAb .pl{position:absolute;top:calc(env(safe-area-inset-top,0px) + 14px);right:16px;min-height:44px;padding:0 18px;border-radius:999px;border:1.5px solid var(--mid,#24262a);background:transparent;color:var(--muted,#8c9298);font:700 15px "DM Sans",system-ui,sans-serif;cursor:pointer}' +
    '#rjAb .pc{position:relative;width:min(230px,58vw);aspect-ratio:1}' +
    '#rjAb svg{position:absolute;inset:-17%;width:134%;height:134%;overflow:visible}' +
    '#rjAb .cd{fill:none;stroke-width:7;stroke-linecap:round;stroke-dasharray:700;transform-origin:155px 155px;transform-box:view-box;animation:rjDes .7s ease-out both,rjGir 1s linear .7s infinite}' +
    '#rjAb .c1{stroke:var(--yellow,#2bd4e0)}#rjAb .c2{stroke:var(--orange,#ff7a2f);stroke-width:5;animation-delay:.12s,.82s;animation-direction:normal,reverse;animation-duration:.7s,1.3s}' +
    '#rjAb img{position:absolute;inset:9%;width:82%;height:82%;border-radius:50%;box-shadow:0 0 0 4px color-mix(in srgb,var(--yellow,#2bd4e0) 40%,transparent),0 18px 50px #000a;animation:rjCai .9s cubic-bezier(.3,0,.4,1) .15s both,rjPula .5s ease-in-out 1.05s 4}' +
    '#rjAb .sb{position:absolute;left:50%;bottom:-11%;width:52%;height:7%;margin-left:-26%;border-radius:50%;background:#000;filter:blur(6px);opacity:.6;animation:rjSC .9s ease .15s both,rjSP .5s ease-in-out 1.05s 4}' +
    '#rjAb .fr{margin-top:46px;min-height:60px;font:var(--dw,700) clamp(40px,13vw,58px)/1 var(--disp,"Barlow Condensed",sans-serif);text-transform:uppercase;color:var(--bone,#f2f4f5);white-space:nowrap}' +
    '#rjAb .fr i{display:inline-block;font-style:normal;animation:rjLe .45s cubic-bezier(.2,1.5,.4,1) both}' +
    '@keyframes rjCai{0%{transform:translateY(-110vh) rotate(-30deg)}70%{transform:translateY(0) scale(1.08,.9)}85%{transform:translateY(-18px) scale(.97,1.03)}100%{transform:none}}' +
    '@keyframes rjPula{50%{transform:translateY(-34px)}}@keyframes rjSC{0%{opacity:0;transform:scale(.3)}70%{opacity:.6;transform:scale(1.1)}}@keyframes rjSP{50%{opacity:.3;transform:scale(.7)}}' +
    '@keyframes rjDes{from{stroke-dashoffset:700}to{stroke-dashoffset:0}}@keyframes rjGir{to{transform:rotate(360deg)}}@keyframes rjLe{from{opacity:0;transform:translateY(40px) scale(.6)}}' +
    '@media(prefers-reduced-motion:reduce){#rjAb *{animation:none!important}#rjAb{transition:opacity .3s}}';
  var st = document.createElement('style'); st.textContent = css;
  var d = document.createElement('div'); d.id = 'rjAb'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Ronald Jump');
  var letras = '';
  for (var i = 0; i < frase.length; i++) { var c = frase[i]; letras += c === ' ' ? ' ' : '<i style="animation-delay:' + (1250 + i * 45) + 'ms">' + (c === "'" ? '&#39;' : c) + '</i>'; }
  d.innerHTML = '<button class="pl" type="button">' + (pt ? 'Pular' : 'Skip') + '</button>' +
    '<div class="pc"><svg viewBox="0 0 310 310" aria-hidden="true"><ellipse class="cd c2" cx="155" cy="155" rx="128" ry="40" transform="rotate(-14 155 155)"/><ellipse class="cd c1" cx="155" cy="155" rx="120" ry="52" transform="rotate(10 155 155)"/></svg>' +
    '<div class="sb"></div><img src="/icons/logo.png" alt="Ronald Jump"></div><div class="fr" aria-live="polite">' + letras + '</div>';
  var root = document.documentElement; root.appendChild(st); root.appendChild(d);
  var feito = false;
  function fechar() {
    if (feito) return; feito = true;
    try { sessionStorage.setItem('rj.abertura', '1'); } catch (e) {}
    d.classList.add('fim');
    setTimeout(function () { d.remove(); st.remove(); }, 500);
  }
  d.querySelector('.pl').addEventListener('click', fechar);
  setTimeout(fechar, reduz ? 1600 : 3300);
})();
