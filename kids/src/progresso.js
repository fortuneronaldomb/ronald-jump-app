// O que o Kids guarda. Fica só neste celular (localStorage) e nada é enviado.
// { apelido, sal, senha, aceite: {em, versao}, limite, agua, som, bichos: [id], dias: {"2026-12-26": {pulos, missoes}} }
const CHAVE = 'kids.dados';
const PADRAO = { apelido: '', sal: '', senha: '', aceite: null, limite: 1, agua: true, som: true, bichos: [], dias: {} };

export function ler() {
  try { return { ...PADRAO, ...JSON.parse(localStorage.getItem(CHAVE) || '{}') }; } catch { return { ...PADRAO }; }
}
export const dados = ler();
export function salvar() {
  try { localStorage.setItem(CHAVE, JSON.stringify(dados)); return true; } catch { return false; }
}
export function apagarTudo() {
  try { localStorage.removeItem(CHAVE); } catch {}
}

export function dia(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export const hoje = () => dados.dias[dia()] || { pulos: 0, missoes: 0 };
export const acabouPorHoje = () => hoje().missoes >= dados.limite || hoje().pulos >= dados.limite * 100;
export function somar(pulos, missoes) {
  const h = hoje();
  dados.dias[dia()] = { pulos: h.pulos + pulos, missoes: h.missoes + missoes };
  const antigos = Object.keys(dados.dias).sort().slice(0, -31); // guarda só o último mês
  for (const k of antigos) delete dados.dias[k];
  salvar();
}
export function semana() {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - 6 + i);
    return { letra: 'DSTQQSS'[d.getDay()], pulos: (dados.dias[dia(d)] || {}).pulos || 0 };
  });
}

// A senha dos pais separa a área deles da área da criança. Não é uma proteção contra quem mexe no celular por dentro.
async function cifrar(senha, sal) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(sal + ':' + senha));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
export async function criarSenha(senha) {
  dados.sal = [...crypto.getRandomValues(new Uint8Array(12))].map((x) => x.toString(16).padStart(2, '0')).join('');
  dados.senha = await cifrar(senha, dados.sal);
}
export const senhaCerta = async (senha) => (await cifrar(senha, dados.sal)) === dados.senha;
