# Checklist para publicar o Ronald Jump nas lojas

Situação em 10/12/2026: o app está **montado e pronto para compilar**, mas
**nada foi enviado** à App Store nem à Google Play.

Atualização em 15/12/2026: entrou a **fase 1 de saúde e relógios** (Apple Saúde,
Health Connect, app do Apple Watch e app do Wear OS). Isso traz itens novos,
marcados com 🆕 e reunidos no item 9. Abaixo, o que ainda falta,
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

## 9. Saúde e relógios (fase 1) 🆕

O que o app faz agora (só no app das lojas, não no site):
- **Perfil > "Salvar meus treinos no Apple Saúde"** (iPhone) ou **"no Health Connect"**
  (Android). Vem **desligado**; quando a pessoa liga, o celular pede permissão.
  Depois, cada treino salvo no app também é gravado lá: "Pular corda", hora de
  início e fim, calorias e número de pulos. O app **só grava**, não lê nada.
  No Android o Health Connect repassa para Samsung Health, Google Fit, Fitbit etc.
- **Relógio como tela extra:** com o app do relógio aberto, ele mostra pulos,
  tempo e calorias ao vivo enquanto o celular conta pela câmera, e vibra a cada
  50 pulos. O relógio **não conta sozinho** (isso é a fase 2).
  - Apple Watch: app que vai **dentro** do app do iPhone (instala junto).
  - Wear OS (Samsung Galaxy Watch 4 ou mais novo, Pixel Watch e outros): app
    separado (`android/relogio/`), mas na **mesma página** da Google Play.

### Apple (App Store)
- ⬜ No site da Apple Developer, no identificador `br.com.ronaldjump.app`, ligar a
  capacidade **HealthKit** (o Xcode faz isso sozinho com "Automatically manage
  signing", já está no arquivo `App.entitlements`).
- ⬜ O app do relógio usa o identificador `br.com.ronaldjump.app.watchkitapp`
  (o Xcode cria junto). No Xcode, escolher a mesma equipe (Team) também no alvo
  **RelogioWatch**.
- ✅ Textos de permissão do app Saúde em português (Info.plist).
- ⬜ **Política de Privacidade** precisa citar o Apple Saúde (a Apple recusa sem
  isso). Texto sugerido abaixo.
- ⬜ Na descrição da loja e nas capturas, mostrar a integração com o app Saúde
  (regra da Apple: o app precisa deixar claro para que usa o HealthKit).
- ⬜ Capturas de tela do **Apple Watch** (a App Store pede quando o app tem
  versão para relógio).
- ⬜ Nas notas para revisão, acrescentar: "Para testar o Apple Saúde: Perfil >
  Salvar meus treinos no Apple Saúde. Para o Apple Watch: abra o Ronald Jump no
  relógio e comece um treino no iPhone; a contagem aparece no relógio."
- ℹ️ Regra da Apple: dados do Apple Saúde não podem ir para anúncios nem para o
  iCloud. O Ronald Jump não faz nenhum dos dois.

### Google (Google Play)
- ⬜ **Formulário "Apps de saúde"** (Play Console > Conteúdo do app): marcar
  "Atividade e condicionamento físico" e justificar cada permissão:
  - *Exercício (gravar):* "Salvar no Health Connect cada treino de pular corda
    feito no app (horário, duração e número de pulos), quando o usuário ativa
    essa opção no Perfil."
  - *Calorias ativas queimadas (gravar):* "Salvar a estimativa de calorias de
    cada treino, para o usuário ver junto com os outros dados de atividade."
  ([como declarar](https://developer.android.com/health-and-fitness/health-connect/publish))
- ⬜ A mesma Política de Privacidade da loja é a que abre pelo Health Connect
  (já ligado no app). Ela precisa citar o Health Connect (texto abaixo).
- ⬜ Atualizar a "Segurança dos dados" (ver `loja/privacidade-respostas.md`).
- ⬜ **App do relógio:** na Play Console, em "Configurações avançadas > Formatos",
  adicionar **Wear OS**, enviar o `.aab` do módulo `relogio` numa faixa
  "Somente Wear OS" e mandar capturas de tela do relógio (redondas, 384×384 ou
  maiores). O app do relógio passa por uma revisão de qualidade própria do Wear OS.
- ⬜ Os dois `.aab` (celular e relógio) têm que ser assinados com a **mesma chave**
  e ter números de versão diferentes (relógio começa em 1000001).
- ℹ️ O Health Connect **não tem** o tipo "pular corda": o treino entra como
  "outro exercício" com o título "Pular corda" e os pulos na anotação.

### Texto sugerido para a Política de Privacidade (site)
> **Apple Saúde e Health Connect.** Se você ativar a opção no Perfil, o app grava
> no Apple Saúde (iPhone) ou no Health Connect (Android) os treinos feitos no
> Ronald Jump: horário, duração, calorias estimadas e número de pulos. O app não
> lê nenhum dado desses serviços. Esses dados ficam no seu celular, sob o
> controle do Apple Saúde / Health Connect, e não são usados para publicidade
> nem vendidos. Você pode desligar a opção a qualquer momento no Perfil e apagar
> os treinos pelo app Saúde ou pelo Health Connect.
>
> **Relógio.** Durante o treino, o celular envia ao seu relógio (Apple Watch ou
> Wear OS) a contagem de pulos, o tempo e as calorias, direto entre os
> aparelhos, para mostrar na tela do relógio. Nada disso é guardado no relógio.

### Testes que só dá para fazer com os aparelhos na mão
- ⬜ iPhone: ligar a opção, fazer um treino curto e conferir no app Saúde >
  Atividade > Exercícios (deve aparecer "Pular corda").
- ⬜ Apple Watch: abrir o app no relógio, começar o treino no iPhone e ver a
  contagem mudar; terminar e ver "Treino final".
- ⬜ Android 14 ou mais novo: ligar a opção (abre a tela do Health Connect),
  fazer um treino e conferir no Health Connect e no Samsung Health / Fitbit.
- ⬜ Android 13: conferir que pede para instalar o Health Connect pela Play Store.
- ⬜ Galaxy Watch / Pixel Watch: instalar o app do relógio (pelo Android Studio,
  enquanto não está na loja), abrir e ver a contagem ao vivo.

### Fase 2 (depois)
- Relógio contando sozinho pelo movimento do pulso (sem câmera).
- Abrir o app do relógio automaticamente quando o treino começa no celular e
  gravar batimentos cardíacos do relógio junto com o treino.

---

## Ordem sugerida

1. Decidir o item 1 (como cobrar).
2. Abrir as contas de desenvolvedor (item 2).
3. Mandar o logo em alta resolução e os dados da empresa.
4. Compilar e testar em celulares e relógios reais (itens 3, 4 e 9).
5. Preparar capturas de tela e textos (item 5).
6. Enviar primeiro para **teste interno/fechado** (TestFlight na Apple, teste
   fechado no Google) — ainda sem publicar para o público.
