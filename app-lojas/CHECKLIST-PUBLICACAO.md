# Checklist para publicar o Ronald Jump nas lojas

Situação em 10/12/2026: o app está **montado e pronto para compilar**, mas
**nada foi enviado** à App Store nem à Google Play. Abaixo, o que ainda falta,
separado por quem faz.

Legenda: ✅ pronto · ⬜ falta fazer · ⚠️ precisa de decisão

---

## 1. Decisão principal: como cobrar dentro das lojas ⚠️

Hoje o Ronald Jump é vendido pela Hotmart (pagamento único, acesso vitalício).
As lojas têm regras próprias para venda de acesso a conteúdo digital:

- **Apple (App Store):** o desbloqueio de recursos digitais precisa ser pela
  compra dentro do app da Apple. No Brasil, desde a mudança anunciada pela Apple
  em junho de 2026 (iOS 26.5 em diante), também é possível ter um link para
  comprar fora do app, mas a Apple cobra 15% sobre vendas feitas até 7 dias
  depois do toque no link (10% no Small Business Program), exige que a compra
  pela Apple também seja oferecida, proíbe o link para menores de 18 anos e
  exige relatório mensal. Fonte: [Alterações no iOS no Brasil](https://developer.apple.com/br/support/app-distribution-in-brazil/).
- **Google Play:** venda de acesso digital tem que usar o Google Play Billing.
  O programa de cobrança alternativa / ofertas externas, na página oficial
  consultada hoje, **não inclui o Brasil**. Fonte: [Google Play Console Help](https://support.google.com/googleplay/android-developer/answer/17161464?hl=en).

**O que muda no app:** a versão que está no ar (v22) não tem tela de compra,
então o app das lojas sai como **grátis com conta**. A tela de compra pela
Hotmart que está sendo preparada (v23) **não pode aparecer** no app das lojas
do jeito que está (botão para pagar na Hotmart).

Caminhos possíveis:
1. **Compra dentro do app nas lojas + Hotmart no site** (recomendado):
   mesmo produto "acesso vitalício", e a conta fica liberada nos dois lugares.
   Apple/Google ficam com 15% (programa para pequenas empresas) a 30%.
2. **App das lojas grátis** e o acesso pago só pelo site: simples, mas quem
   baixar da loja usa de graça.
3. **App das lojas só para quem já comprou (só login)**: arriscado; a Apple
   costuma recusar quando o app não deixa comprar dentro dele.

Enquanto isso não for decidido, dá para publicar a versão grátis (caminho 2)
como teste, ou esperar.

---

## 2. Contas de desenvolvedor (Ronaldo) ⬜

- ⬜ **Apple Developer Program** — US$ 99 por ano. Pode ser como pessoa física
  (aparece seu nome na loja) ou como empresa (aparece o nome da empresa; precisa
  do número **D-U-N-S**, que é gratuito e pode levar alguns dias).
  https://developer.apple.com/programs/
- ⬜ **Google Play Console** — US$ 25, pagamento único. Também tem conta pessoal
  ou de organização (organização pede D-U-N-S).
  https://play.google.com/console/signup
- ⚠️ **Atenção, conta pessoal no Google:** contas pessoais novas precisam fazer
  um **teste fechado com pelo menos 12 testadores por 14 dias seguidos** antes de
  liberar o app para todo mundo ([regra do Google](https://support.google.com/googleplay/android-developer/answer/14151465)).
  Conta de organização (CNPJ) não tem essa exigência. Se você tem a empresa,
  vale abrir como organização.
- ⬜ Aceitar os contratos (Apple: "Paid Apps Agreement" se for vender dentro do
  app) e cadastrar dados bancários e fiscais nas duas lojas.

## 3. Quem vai compilar (gerar o arquivo do app) ⬜

- **Android:** qualquer computador com Android Studio. Gera um arquivo `.aab`.
- **iPhone:** precisa de um **Mac** com Xcode. Sem Mac, dá para usar um serviço
  de compilação na nuvem (por exemplo Codemagic ou Ionic Appflow), ou um
  programador com Mac.
- ⬜ **Chave de assinatura do Android** (arquivo `.jks`): criar uma vez e
  **guardar com muito cuidado** (cópia fora do computador). Ative o
  "Play App Signing" no Console, assim o Google guarda a chave principal.
  Nunca colocar essa chave no GitHub (a pasta já está configurada para ignorar).
- ⬜ **Assinatura da Apple:** no Xcode, marcar "Automatically manage signing" e
  escolher sua equipe (Team) da conta de desenvolvedor.

## 4. Itens técnicos do app

- ✅ Identificador `br.com.ronaldjump.app` (não dá para trocar depois de publicar;
  confira se é esse mesmo que você quer).
- ✅ Permissão de câmera com explicação (iPhone e Android).
- ✅ Ícones e tela de abertura gerados do logo.
- ⬜ **Ícone em alta resolução:** a Apple exige ícone de 1024×1024. O que temos
  foi ampliado do logo de 450×450 e pode ficar levemente borrado. Ideal: mandar
  o logo original em alta (PNG ou vetor) para refazer.
- ✅ Excluir conta dentro do app (exigência da Apple e do Google) — já existe em
  Perfil > Excluir minha conta.
- ⬜ **Página na web para excluir conta** (o Google pede um link): a página
  `/excluir-conta` está na v23, ainda não publicada.
- ⬜ Testar o app de verdade em um iPhone e um Android (câmera, login, ranking,
  excluir conta) antes de enviar. Aqui só foi testado no navegador com câmera
  simulada: abriu, carregou o detector com o modelo interno e ligou a câmera.

## 5. Textos e imagens da loja ⬜

Rascunho dos textos em [loja/textos-da-loja.md](loja/textos-da-loja.md).

- ⬜ **Capturas de tela:**
  - App Store: iPhone 6,9" (1320×2868 ou 1290×2796), de 3 a 10 imagens.
  - Google Play: de 2 a 8 capturas de celular + **imagem de destaque 1024×500**
    + ícone 512×512.
- ⬜ Vídeo curto de demonstração (opcional, mas ajuda muito num app de câmera).
- ⬜ Categoria: Saúde e fitness (Health & Fitness).
- ⬜ Classificação etária: responder o questionário nas duas lojas. Como o
  cadastro pede 18 anos ou mais, marcar isso de forma coerente.

## 6. Privacidade e informações legais ⬜

- ⬜ **Política de Privacidade com os dados da empresa** (razão social, CNPJ,
  endereço, e-mail de contato). O link que vai nas lojas:
  `https://app.ronaldjump.com.br/privacidade.html`.
- ⬜ **E-mail de suporte** e **site de suporte** (pode ser o site do curso).
- ⬜ Responder o formulário de privacidade das lojas ("App Privacy" na Apple e
  "Segurança dos dados" no Google). Respostas sugeridas em
  [loja/privacidade-respostas.md](loja/privacidade-respostas.md).

## 7. Revisão da Apple ⬜

- ⬜ Criar uma **conta de teste** (e-mail e senha) para o revisor da Apple
  entrar no app. Colocar nas "Notas para revisão".
- ⬜ Nas notas, explicar: "O app usa a câmera frontal para contar saltos de corda.
  O vídeo é analisado só no aparelho, nada é gravado nem enviado. Para testar,
  apoie o iPhone em pé a 2 metros e pule."
- ℹ️ A Apple recusa apps que parecem só um site dentro de um app. O Ronald Jump
  tem função própria (câmera + detector no aparelho, funciona sem internet para
  treinar), o que ajuda.

## 8. Servidor (Railway)

- ✅ O servidor já aceita o app das lojas (CORS liberado para o app).
- ✅ O app aponta para `https://app.ronaldjump.com.br`.
- ⬜ Se no futuro tiver compra dentro do app, o servidor precisa conferir as
  compras da Apple e do Google (trabalho novo, a fazer depois da decisão do item 1).

---

## Ordem sugerida

1. Decidir o item 1 (como cobrar).
2. Abrir as contas de desenvolvedor (item 2).
3. Mandar o logo em alta resolução e os dados da empresa.
4. Compilar e testar em celulares reais (item 3 e 4).
5. Preparar capturas de tela e textos (item 5).
6. Enviar primeiro para **teste interno/fechado** (TestFlight na Apple, teste
   fechado no Google) — ainda sem publicar para o público.
