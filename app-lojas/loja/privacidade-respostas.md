# Respostas sugeridas para os formulários de privacidade das lojas

Baseado no que o app faz hoje (v22) e na Política de Privacidade.
Se o app mudar (por exemplo, compra dentro do app), revise estas respostas.

## Apple: "App Privacy" (rótulo de privacidade)

**Rastreamento (tracking):** Não. O app não rastreia usuários nem usa anúncios.

Dados coletados (todos **ligados à identidade** do usuário e **não** usados para rastreamento):

| Tipo na Apple | O que é no Ronald Jump | Finalidade |
|---|---|---|
| Contact Info > Email Address | e-mail da conta | App Functionality |
| Contact Info > Name | nome de exibição | App Functionality |
| User Content > Photos or Videos | foto de perfil (opcional) | App Functionality |
| Health & Fitness > Fitness | treinos (saltos, duração, data) | App Functionality |
| Health & Fitness > Health | peso (para calorias) | App Functionality |
| Identifiers > User ID | identificador da conta | App Functionality |
| Other Data | país | App Functionality |

Não coletado: localização, contatos, histórico de navegação, dados de compra
(nesta versão), diagnósticos/analytics, áudio, vídeo da câmera.

Observação: o vídeo da câmera **não** conta como coletado, porque nunca sai do
aparelho.

Apple Saúde (desde 15/12/2026): o app **grava** treinos no app Saúde, mas isso
acontece dentro do próprio iPhone e não é enviado ao servidor, então **não muda**
a tabela acima. O app não lê nada do app Saúde. O mesmo vale para a contagem
enviada ao Apple Watch (vai direto do iPhone para o relógio).

## Google Play: "Segurança dos dados"

- O app coleta ou compartilha dados? **Sim, coleta.** Não compartilha com terceiros.
- Dados criptografados em trânsito? **Sim** (HTTPS).
- O usuário pode pedir a exclusão dos dados? **Sim** (dentro do app e pela página web de exclusão).

| Categoria no Google | Item | Obrigatório? | Finalidade |
|---|---|---|---|
| Informações pessoais | Nome | Sim (para conta) | Funcionalidade do app, gerenciamento da conta |
| Informações pessoais | Endereço de e-mail | Sim (para conta) | Funcionalidade do app, gerenciamento da conta |
| Informações pessoais | IDs do usuário | Sim | Gerenciamento da conta |
| Saúde e fitness | Informações de saúde (peso) | Opcional | Funcionalidade do app |
| Saúde e fitness | Informações de fitness (treinos) | Sim (para conta) | Funcionalidade do app |
| Fotos e vídeos | Fotos (foto de perfil) | Opcional | Funcionalidade do app |

Usar sem conta: os treinos ficam só no celular e nada é enviado.

Health Connect (desde 15/12/2026): o app grava treinos e calorias no Health
Connect, dentro do próprio celular; nada disso vai para o servidor, então a
tabela acima não muda. Mas é obrigatório preencher também o formulário
**"Apps de saúde"** (ver item 9 do CHECKLIST-PUBLICACAO.md). A contagem enviada
ao relógio Wear OS vai direto do celular para o relógio.

**Permissão de câmera (declaração):** usada para contar saltos em tempo real no
aparelho; nenhuma imagem é guardada ou transmitida.
