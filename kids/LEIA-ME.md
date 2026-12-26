# Ronald Jump Kids

Versão infantil do Ronald Jump. Fica toda nesta pasta e não usa contas, ranking nem servidor de dados do app adulto. Do app adulto ela só aproveita o contador (`src/jump-counter.js`), o detector de corpo (`vision_*`) e os ícones.

- Rodar: `npm install`, `node kids/montar.mjs` e `node kids/servidor.mjs` (porta 3100, ou `PORT`).
- Editar: `kids/src/`. O `kids/app.js` é gerado pelo `montar.mjs`.
- Tudo o que o Kids sabe da criança fica no celular (`localStorage`, chave `kids.dados`). O servidor só entrega arquivos, e a regra `connect-src 'self'` impede a página de enviar dados para outro endereço.

## Antes de publicar

- `kids/termo.html` é uma minuta: faltam os dados da empresa e a revisão de um advogado. Ao mudar o texto, mude `VERSAO_TERMO` em `kids/src/jogo.js`, e o app pede uma nova autorização.
- Testar com crianças de verdade em celulares comuns (até agora só câmera simulada, com um adulto).
