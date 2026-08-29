💳 Integração Asaas - Gateway de Pagamentos (SaaS)
Este documento detalha a arquitetura, as rotas e os métodos criados para o sistema de assinaturas e pagamentos do nosso SaaS utilizando a API do Asaas. O sistema foi construído no padrão Checkout Transparente, garantindo máxima segurança (PCI Compliance) e controle total sobre a jornada do usuário.

📌 1. Visão Geral da Arquitetura
O fluxo de pagamento é dividido em duas frentes principais:

Frontend (Sua Tela): Captura os dados do lead. Se a escolha for Cartão de Crédito, o frontend usa o script oficial Asaas.js para tokenizar o cartão diretamente nos cofres do Asaas, recebendo apenas um creditCardToken.

Backend (NestJS): Recebe os dados do lead (e o token do cartão, se aplicável), cria o cliente, cadastra no banco como PENDING_PAYMENT e gera a assinatura. O sistema só libera o acesso (ACTIVE) quando o Asaas dispara a confirmação para a rota do nosso Webhook.

⚙️ 2. Variáveis de Ambiente (.env)
Para que os módulos funcionem, as seguintes variáveis devem estar configuradas:

# URL base do Asaas (Sandbox para testes, API de Produção para lançamento)
ASAAS_API_URL="https://sandbox.asaas.com/api/v3"

# Chave de API gerada no painel do Asaas
ASAAS_API_KEY="sua_chave_de_api_aqui"

# Token de segurança criado no painel de Webhooks do Asaas para blindar nossa rota
ASAAS_WEBHOOK_TOKEN="seu_token_secreto_de_webhook"



🗄️ 3. Banco de Dados (Prisma)
O esquema do banco foi atualizado para rastrear os clientes no gateway.

Modelo Tenant:

status: Adicionado suporte ao status PENDING_PAYMENT.

asaasCustomerId: Armazena o ID do cliente criado no Asaas (ex: cus_00001).

asaasSubscriptionId: Armazena o ID da cobrança recorrente (ex: sub_00001).

Modelo SaaSPlan:

gatewayPlanId (opcional): Identificador genérico do plano.

Nota: A inteligência de limites (maxBots, hasAutomation, durationDays) reside no nosso banco. Apenas o price é enviado ao Asaas.

🚀 4. Rotas da API
🛒 A. Rota de Checkout (Criação de Assinatura)
Endpoint: POST /checkout/process

Responsabilidade: Receber os dados do Frontend, provisionar a conta e gerar a cobrança no Asaas.

Payload Esperado (Body):

JSON

{
  "name": "Nome do Lead",
  "email": "lead@email.com",
  "password": "SenhaDoPainel!",
  "tenantName": "Nome da Empresa do Lead",
  "cpfCnpj": "00000000000",
  "planId": "ID_DO_SAASPLAN_NO_BANCO_DE_DADOS",
  "billingType": "PIX", // ou "BOLETO", ou "CREDIT_CARD"
  
  // SE FOR CARTÃO DE CRÉDITO, ESTES CAMPOS SÃO OBRIGATÓRIOS:
  "creditCardToken": "tok_123456789...", 
  "postalCode": "01310900",
  "addressNumber": "1578",
  "phone": "11999999999"
}


Retorno: Devolve o status da assinatura e a URL de pagamento (invoiceUrl) para exibir o QR Code do Pix ou o Boleto.

🔔 B. Rota do Webhook (Ouvinte do Asaas)
Endpoint: POST /webhook/asaas

Responsabilidade: Receber notificações do Asaas, localizar a conta do cliente via externalReference e alterar o status/dias de acesso.

Headers Obrigatórios: asaas-access-token (validado contra o .env).

Eventos Tratados:

PAYMENT_RECEIVED / PAYMENT_CONFIRMED: Muda o Tenant para ACTIVE, soma os dias de duração do plano (durationDays) e envia e-mail de boas-vindas.

PAYMENT_REFUNDED / PAYMENT_CHARGEBACK_REQUESTED: Aciona o "Kill Switch", mudando o Tenant para BANNED.

PAYMENT_OVERDUE: Muda o status do Tenant para OVERDUE (inadimplente).

🛠️ 5. Serviços e Métodos (Classes Internas)
AsaasService (src/asaas/asaas.service.ts)
Responsável exclusivamente pela comunicação HTTP via Axios com a API do Asaas.

createCustomer(name, email, cpfCnpj): Bate na rota /customers. Retorna o ID único do cliente. O CPF/CNPJ deve passar na validação matemática.

createSubscription(...): Bate na rota /subscriptions. Recebe o billingType. Se for CREDIT_CARD, anexa obrigatoriamente o objeto creditCardHolderInfo e o creditCardToken. O vencimento de Pix/Boleto é configurado dinamicamente para D+1.

CheckoutService (src/payment/checkout.service.ts)
O orquestrador das regras de negócio.

handleNewCheckout(dto):

Verifica duplicidade de e-mail.

Cria Customer no Asaas.

Cria Usuário e Tenant no Prisma (status: PENDING_PAYMENT).

Gera o JSON de rastreio: {"tenantId": "...", "planId": "..."}.

Injeta o JSON no campo externalReference do Asaas na criação da Assinatura.

🧪 6. Como Testar (Guia de Sandbox)
Para testar sem um Frontend pronto, utilize o Postman ou Insomnia:

Gere um CPF Válido: O Asaas recusa CPFs "000.000.000-00". Use um gerador de CPF na web.

Para testar PIX/Boleto: Basta disparar a requisição POST para /checkout/process com o payload padrão.

Para testar Cartão de Crédito:

Passo 3.1: Bater em POST [https://sandbox.asaas.com/api/v3/creditCard/tokenize](https://sandbox.asaas.com/api/v3/creditCard/tokenize) (enviando a chave do Asaas no header customizado access_token). Use o cartão de testes 0000000000000001 e um customer gerado previamente.

Passo 3.2: Pegar o creditCardToken devolvido na resposta.

Passo 3.3: Disparar para a rota local /checkout/process informando billingType: "CREDIT_CARD", o token obtido, CEP, Número e Telefone.

Fim da Documentação.