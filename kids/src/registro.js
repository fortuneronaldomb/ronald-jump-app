// Registro sem nome da autorização. Sai do celular só isto: um código aleatório, a versão do termo e a data.
// Nada da criança é enviado. Sem internet, tenta de novo na próxima vez que o app abrir, sem travar a brincadeira.
import { dados, salvar } from './progresso.js';

const URL_ACEITE = document.querySelector('meta[name="servidor-aceite"]').content; // o servidor libera só este endereço
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32 letras, sem as que se confundem (I, O, 0, 1)
const CHAVE_RETIRAR = 'kids.retirar'; // códigos retirados que ainda não chegaram ao servidor

export function novoCodigo() {
  const l = [...crypto.getRandomValues(new Uint8Array(12))].map((x) => LETRAS[x % 32]).join('');
  return `RJK-${l.slice(0, 4)}-${l.slice(4, 8)}-${l.slice(8)}`;
}

// fim true: o servidor respondeu e não adianta repetir. fim false: falta de rede, servidor fora, excesso de pedidos ou termo ainda em troca (409).
async function enviar(caminho, corpo) {
  try {
    const r = await fetch(URL_ACEITE + caminho, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo),
      credentials: 'omit', keepalive: true, signal: AbortSignal.timeout(20000),
    });
    return { fim: r.status < 500 && r.status !== 429 && r.status !== 409, ok: r.ok };
  } catch { return { fim: false, ok: false }; }
}

function pendentes() {
  try { return JSON.parse(localStorage.getItem(CHAVE_RETIRAR) || '[]'); } catch { return []; }
}
function guardarPendentes(l) {
  try { if (l.length) localStorage.setItem(CHAVE_RETIRAR, JSON.stringify(l)); else localStorage.removeItem(CHAVE_RETIRAR); } catch {}
}
export function retirar(codigo) {
  if (codigo) guardarPendentes([...pendentes(), codigo]);
}

let enviando = null;
export function sincronizar() {
  enviando = enviando || (async () => {
    for (const codigo of pendentes()) {
      if ((await enviar('/api/kids/retirar', { codigo })).fim) guardarPendentes(pendentes().filter((x) => x !== codigo));
    }
    const a = dados.aceite;
    if (a && a.codigo && !a.registro) {
      const r = await enviar('/api/kids/aceite', { codigo: a.codigo, versao: a.versao, em: a.em });
      if (r.fim && dados.aceite === a) { a.registro = r.ok ? 'feito' : 'recusado'; salvar(); }
    }
  })().finally(() => { enviando = null; });
  return enviando;
}
