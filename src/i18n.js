// Idioma do app: português (padrão no Brasil e em Portugal) ou inglês (todos os outros).
// Os textos ficam escritos em português no código; t() e tt`` trocam pelo inglês de src/en.json.
// Para forçar um idioma: ?lang=en ou ?lang=pt no endereço (fica salvo), ou o seletor no Perfil.
import EN from "./en.json";

const CHAVE = "rj.lang";
function escolher() {
  try {
    const q = new URLSearchParams(location.search).get("lang");
    if (q === "en" || q === "pt") localStorage.setItem(CHAVE, q);
  } catch {}
  let salvo = "";
  try { salvo = localStorage.getItem(CHAVE) || ""; } catch {}
  if (salvo === "en" || salvo === "pt") return salvo;
  const l = (navigator.languages && navigator.languages[0]) || navigator.language || "pt";
  return /^pt\b/i.test(l) ? "pt" : "en";
}

export const LANG = escolher();
export const LOCALE = LANG === "en" ? "en-US" : "pt-BR";
const DIC = LANG === "en" ? EN : null;

// Texto simples
export const t = (s) => (DIC && typeof s === "string" && DIC[s]) || s;

// Texto com valores: tt`Meta definida: ${n} saltos.` procura "Meta definida: {0} saltos."
export function tt(partes, ...vals) {
  let chave = "";
  partes.forEach((p, i) => { chave += p + (i < vals.length ? `{${i}}` : ""); });
  const alvo = (DIC && DIC[chave]) || chave;
  return alvo.replace(/\{(\d+)\}/g, (m, i) => (+i < vals.length ? String(vals[+i]) : m));
}

export function mudarIdioma(l) {
  try { localStorage.setItem(CHAVE, l); } catch {}
  const u = new URL(location.href); u.searchParams.delete("lang"); location.replace(u.href);
}

// Traduz os textos fixos do HTML (só roda em inglês).
export function traduzirPagina(raiz = document) {
  try { document.documentElement.lang = LANG === "en" ? "en" : "pt-BR"; } catch {}
  if (!DIC) return;
  if (raiz === document && document.title) document.title = t(document.title);
  const andar = document.createTreeWalker(raiz.body || raiz, NodeFilter.SHOW_TEXT);
  const nos = [];
  while (andar.nextNode()) nos.push(andar.currentNode);
  for (const n of nos) {
    const p = n.parentNode && n.parentNode.nodeName;
    if (p === "SCRIPT" || p === "STYLE") continue;
    const txt = n.nodeValue, limpo = txt.trim();
    if (!limpo || !DIC[limpo]) continue;
    n.nodeValue = txt.replace(limpo, DIC[limpo]);
  }
  for (const el of (raiz.body || raiz).querySelectorAll("[placeholder],[aria-label],[alt],[title]")) {
    for (const a of ["placeholder", "aria-label", "alt", "title"]) {
      const v = el.getAttribute(a);
      if (v && DIC[v.trim()]) el.setAttribute(a, DIC[v.trim()]);
    }
  }
  const desc = document.querySelector('meta[name="description"]');
  if (desc && DIC[desc.content]) desc.content = DIC[desc.content];
}
