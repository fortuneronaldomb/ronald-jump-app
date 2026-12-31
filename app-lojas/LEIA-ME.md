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
| Versão | 1.40.0 (número de build 1), igual à v40 do site |
| Câmera | Permissão pedida com o texto explicando que nada é gravado |
| Ícones e tela de abertura | Gerados a partir do logo (fundo preto `#0a0a0a`) |
| Orientação | Só em pé (retrato) |
| iPhone/iPad | Só iPhone (menos telas para revisar e fotografar) |
| Backup do Android | Desligado para não copiar o login para outro aparelho |
| Servidor | Já aceita chamadas do app (CORS para `capacitor://localhost` e `https://localhost`) |
| Apple Saúde (iPhone) | Opção no Perfil; grava cada treino como "Pular corda" (`ios/App/App/RJSaudePlugin.swift`) |
| Health Connect (Android) | Opção no Perfil; grava treino + calorias (`android/app/.../RJSaudePlugin.kt`) |
| Apple Watch | App do relógio que mostra a contagem ao vivo (`ios/App/RelogioWatch/`, alvo RelogioWatch no Xcode) |
| Wear OS (Galaxy Watch, Pixel Watch) | App do relógio que mostra a contagem ao vivo (`android/relogio/`) |

Diferenças do app das lojas em relação ao site (feitas automaticamente pelo `montar-www.mjs`):
- some o aviso "Adicione à tela inicial" e o guia de instalação;
- some o aviso "Nova versão disponível" (no app, a atualização vem pela loja);
- some o link "Versão estável (sem conta)";
- a Política de Privacidade abre dentro do app, com botão "Voltar";
- o modelo de detecção vem dentro do app (abre mais rápido e funciona sem internet);
- entra a ponte `nativo/saude-relogio.js`: a opção "Salvar meus treinos no Apple Saúde /
  Health Connect" no Perfil e o envio da contagem ao vivo para o relógio.

### Relógios
- **Apple Watch:** o Xcode compila o app do relógio junto com o do iPhone (alvo
  `RelogioWatch`, embutido no app). Para testar, rode o alvo `RelogioWatch` num
  relógio pareado ou no simulador de iPhone + Watch.
- **Wear OS:** no Android Studio, escolha o módulo `relogio` e rode num relógio
  (ou emulador Wear OS pareado). Para a loja, gere o `.aab` de `relogio` à parte
  (Build > Generate Signed App Bundle > módulo relogio), com a mesma chave do app.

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
2. Aumente a versão: `versionCode` e `versionName` em `android/app/build.gradle`
   e em `android/relogio/build.gradle`; `MARKETING_VERSION` e
   `CURRENT_PROJECT_VERSION` no Xcode (nos alvos App e RelogioWatch).
3. `npm run preparar`, gere o pacote e envie à loja.

Veja também o [CHECKLIST-PUBLICACAO.md](CHECKLIST-PUBLICACAO.md) com tudo o
que falta antes de enviar às lojas.
