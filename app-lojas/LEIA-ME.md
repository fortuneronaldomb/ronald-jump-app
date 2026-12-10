# Ronald Jump para App Store e Google Play

Esta pasta é o **app das lojas** (iPhone e Android). Ela é separada do site:
o Railway **não usa** nada daqui, e nada aqui foi publicado ou enviado às lojas.

O app das lojas é o mesmo Ronald Jump do site, empacotado com o
[Capacitor](https://capacitorjs.com) (versão 9). Ele já vem com tudo dentro
(telas, detector de movimento e modelo), e só usa a internet para login,
treinos salvos e ranking, no servidor `https://app.ronaldjump.com.br`.

## O que já está pronto

| Item | Situação |
|---|---|
| Projeto Android (`android/`) | Pronto para abrir no Android Studio |
| Projeto iPhone (`ios/`) | Pronto para abrir no Xcode (precisa de um Mac) |
| Identificador do app | `br.com.ronaldjump.app` (iguais nas duas lojas) |
| Nome na tela do celular | Ronald Jump |
| Versão | 1.22.0 (número de build 1) |
| Câmera | Permissão pedida com o texto explicando que nada é gravado |
| Ícones e tela de abertura | Gerados a partir do logo (fundo preto `#0a0a0a`) |
| Orientação | Só em pé (retrato) |
| iPhone/iPad | Só iPhone (menos telas para revisar e fotografar) |
| Backup do Android | Desligado para não copiar o login para outro aparelho |
| Servidor | Já aceita chamadas do app (CORS para `capacitor://localhost` e `https://localhost`) |

Diferenças do app das lojas em relação ao site (feitas automaticamente pelo `montar-www.mjs`):
- some o aviso "Adicione à tela inicial" e o guia de instalação;
- some o aviso "Nova versão disponível" (no app, a atualização vem pela loja);
- some o link "Versão estável (sem conta)";
- a Política de Privacidade abre dentro do app, com botão "Voltar";
- o modelo de detecção vem dentro do app (abre mais rápido e funciona sem internet).

## Como gerar o app (para quem for compilar)

Precisa de: Node.js 24 ou mais novo; Android Studio 2026.1.4 ou mais novo
(Android); Mac com Xcode 27 ou mais novo (iPhone).

```bash
cd app-lojas
npm install
npm run android   # monta o app e abre no Android Studio
npm run ios       # monta o app e abre no Xcode (no Mac)
```

- `npm run montar` copia os arquivos do site (raiz do repositório) para `www/`
  e faz os ajustes. Se um ajuste não encaixar (porque o código do site mudou),
  ele para e diz qual foi, em vez de gerar um app quebrado.
- Outro servidor: `npm run montar -- https://outro.endereco`.
- Ícones novos: troque as imagens em `assets/` e rode `npm run icones`.

### Sempre que o site ganhar uma versão nova
1. Atualize os arquivos soltos na raiz do repositório (como já é feito hoje).
2. Aumente a versão: `versionCode` e `versionName` em `android/app/build.gradle`;
   `MARKETING_VERSION` e `CURRENT_PROJECT_VERSION` no Xcode.
3. `npm run preparar`, gere o pacote e envie à loja.

Veja também o [CHECKLIST-PUBLICACAO.md](CHECKLIST-PUBLICACAO.md) com tudo o
que falta antes de enviar às lojas.
