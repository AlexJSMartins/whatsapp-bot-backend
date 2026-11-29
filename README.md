<div align="center">

# ⚡ Super Facilita Chat — Back-end API

**Motor SaaS Multi-Tenant de Automação para WhatsApp com API Oficial da Meta, Inteligência Artificial (Google Gemini), Filas Assíncronas e Billing Recorrente**

[![NestJS](https://img.shields.io/badge/NestJS-API-E0234E?style=for-the-badge&logo=nestjs&logoColor=white)](https://nestjs.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5+-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-ORM-2D3748?style=for-the-badge&logo=prisma&logoColor=white)](https://www.prisma.io/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Redis](https://img.shields.io/badge/Redis-BullMQ_%26_PubSub-DC382D?style=for-the-badge&logo=redis&logoColor=white)](https://redis.io/)
[![Socket.IO](https://img.shields.io/badge/Socket.IO-Realtime-010101?style=for-the-badge&logo=socketdotio&logoColor=white)](https://socket.io/)
[![Meta Cloud API](https://img.shields.io/badge/Meta_Cloud_API-v24.0-0668E1?style=for-the-badge&logo=meta&logoColor=white)](https://developers.facebook.com/docs/whatsapp/cloud-api)
[![Google Gemini](https://img.shields.io/badge/Google_Gemini-AI-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white)](https://ai.google.dev/)
[![Cloudflare R2](https://img.shields.io/badge/Cloudflare_R2-Storage-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)](https://www.cloudflare.com/developer-platform/r2/)

[Sobre](#-sobre-o-projeto) •
[Arquitetura](#-arquitetura-do-sistema) •
[Banco de Dados](#-modelagem-de-dados-prisma--postgresql) •
[Módulos](#-módulos-e-funcionalidades) •
[Endpoints](#-principais-endpoints-e-webhooks) •
[Stack](#-stack-tecnológica) •
[Instalação](#-como-rodar-localmente) •
[Deploy](#-deploy-em-produção) •
[Autor](#-autor)

</div>

---

## 🚀 Sobre o Projeto

Este repositório contém o **back-end oficial do Super Facilita Chat**, construído com **NestJS + TypeScript + Prisma + PostgreSQL + Redis**. Ele atua como o orquestrador central de todo o ecossistema SaaS, atendendo simultaneamente:

- 🌐 **Painel Web (React + Vite)**
- 📱 **Aplicativo Mobile (Flutter)**
- 🔗 **Automações Externas (n8n, Gateways de Pagamento e Impressão Térmica)**

### ✨ Diferenciais de Engenharia
- **Multi-Tenancy Isolado:** Separação lógica rigorosa por `tenantId` embutido no JWT, com suporte a múltiplos números oficiais de WhatsApp (`WhatsappSession`) respeitando os limites dinâmicos do plano (`maxBots`, `hasAutomation`).
- **Orquestração Oficial da Meta (v24.0):** Recepção de webhooks com **controle de idempotência** (`ProcessedMessage`), rastreamento automático da **janela de 24 horas** (`lastCustomerMessageAt` / `is24hWindowOpen`), sincronização de templates e transcodificação de áudio com **FFmpeg**.
- **Atendimento Híbrido (IA + Humano):** Motor conversacional com **Google Gemini** por tenant, disparo de funis comerciais, detecção de intenções de sistema (`[ACAO:...]`) e troca instantânea entre `BotStatus.ACTIVE` e `BotStatus.PAUSED`.
- **Escala e Tempo Real:** Filas assíncronas com **BullMQ** sobre **Redis** para campanhas em massa, WebSockets em tempo real via **Socket.IO** (com Redis Adapter) e notificações push via **Firebase Cloud Messaging (FCM)**.
- **Billing Completo & Atribuição:** Checkout transparente e recorrência via **Asaas**, compatibilidade com **Kiwify** e envio server-side de conversões para a **Meta Conversions API (CAPI)**.
- **Auto-Higiene de Infraestrutura:** Rotina noturna via `@nestjs/schedule` (Cron à meia-noite) para limpeza de mensagens antigas (30 dias) e chaves de idempotência (7 dias), além de auto-exclusão de mídias no **Cloudflare R2** após 20 dias.

---

## 🧭 Arquitetura do Sistema

```mermaid
flowchart TD
    Clients["🌐 Web React + 📱 App Flutter"]
    Meta["📲 Meta WhatsApp Cloud API v24.0"]
    Payments["💳 Gateways: Asaas & Kiwify"]
    External["🔗 n8n & Gateway de Impressao"]

    subgraph Core["⚡ NestJS API Core"]
        Auth["🔐 Auth JWT + Multi-Tenant"]
        Webhook["📥 Webhook Engine + Idempotencia"]
        AI["🤖 Gemini AI + Funis Comerciais"]
        Campaigns["📣 Campaign Worker · BullMQ"]
        Realtime["🔌 EventsGateway · Socket.IO"]
        Billing["💰 Checkout + SaaS Plans + Meta CAPI"]
        Cron["🧹 Cleanup Cron Job · Meia-noite"]
        Typebot["🧪 Typebot Bridge · Em Implementacao"]
    end

    subgraph Infra["🧱 Infraestrutura e Servicos Externos"]
        PG["🐘 PostgreSQL 17 · Prisma ORM"]
        Redis["⚡ Redis · BullMQ & Socket Adapter"]
        R2["☁️ Cloudflare R2 · Storage S3"]
        FCM["🔔 Firebase Admin · Push FCM"]
        SMTP["📧 SMTP Hostinger · E-mails"]
    end

    Clients -->|REST + WebSocket| Auth
    Clients <-->|Tempo Real| Realtime
    Meta -->|Webhooks| Webhook
    Webhook -->|Respostas & Midia| Meta
    Payments -->|Webhooks de Pagamento| Billing
    Billing -->|Evento Purchase| Meta
    External <-->|API Key & Webhooks| Core

    Auth --> PG
    Webhook --> AI
    Webhook --> Typebot
    Webhook --> Realtime
    Webhook --> FCM
    AI --> PG
    Campaigns <--> Redis
    Campaigns --> Meta
    Core --> R2
    Billing --> SMTP
    Cron --> PG
```

---

## 🗄️ Modelagem de Dados (Prisma + PostgreSQL)

O banco relacional utiliza **PostgreSQL** gerenciado via **Prisma ORM**, com proteção contra exclusões em cascata acidentais em dados críticos de negócio e `onDelete: Cascade` apenas no histórico de mensagens do contato.

```mermaid
erDiagram
    WhatsappSession ||--o| Tenant : "vincula"
    Tenant ||--o{ User : "possui"
    Tenant ||--o{ Product : "cadastra"
    Tenant ||--o{ Contact : "atende"
    Tenant ||--o{ MessageTemplate : "gerencia"
    Tenant ||--o{ UserAgreement : "registra"
    User ||--o{ UserAgreement : "aceita"
    Contact ||--o{ Message : "troca"
```

### 📋 Resumo das Entidades Principais

| Modelo | Tabela | Responsabilidade |
| :--- | :--- | :--- |
| **`WhatsappSession`** | `whatsapp_sessions` | Armazena credenciais oficiais da Meta (`phoneNumberId`, `wabaId`, `accessToken`, `verifyToken`), vínculo de proprietário (`userId`) e conexão `1:1` com o `Tenant`. |
| **`Tenant`** | `tenants` | Unidade central multi-tenant: configurações de IA (`geminiApiKey`, `geminiPromptTemplate`, `botName`), chaves de automação (`apiKey`, `webhookUrl`, `n8nWebhookToken`) e controle financeiro (`status`, `planType`, `expiresAt`, `asaasCustomerId`, `asaasSubscriptionId`, `maxBots`, `hasAutomation`). |
| **`User`** | `users` | Usuários do painel com senha criptografada (`passwordHash`), token FCM para push mobile/web (`fcmToken`) e tokens de recuperação de senha. |
| **`Contact`** | `contacts` | Leads únicos por `(tenantId, waId)`, estado do bot (`ACTIVE`/`PAUSED`), funil atual (`currentProductId`, `currentStep`, `mainFunnelExecuted`), etiquetas (`tags`), controle da **janela de 24h** (`lastCustomerMessageAt`, `is24hWindowOpen`) e `typebotSessionId` *(em implementação)*. |
| **`Message`** | `messages` | Histórico completo vinculado ao contato com `wamid` único da Meta, papel (`USER`/`MODEL`), status de entrega, tipo de mídia (`mediaUrl`, `mimeType`) e snapshot de template (`isTemplate`, `templateName`). |
| **`MessageTemplate`** | `message_templates` | Modelos oficiais da Meta com estrutura JSON `components`, categoria (`MARKETING`, `UTILITY`, `AUTHENTICATION`), status (`DRAFT`, `PENDING`, `APPROVED`, `REJECTED`, `PAUSED`, `DISABLED`), `wabaTemplateId` e `rejectionReason`. |
| **`Product`** | `products` | Catálogo de produtos/serviços com `keywords` gatilho, benefícios, URL de checkout, funis estruturados em JSON (`salesFunnel`, `triggeredFunnels`) e `typebotId` *(em implementação)*. |
| **`SaaSPlan`** | `saas_plans` | Planos comerciais mapeados para **Asaas** (`gatewayPlanId`) e **Kiwify** (`kiwifyProductId`), definindo `durationDays`, `price`, `maxBots` e `hasAutomation`. |
| **`UserAgreement`** | `user_agreements` | Auditoria jurídica e LGPD: registra `documentType`, `documentVersion`, `ipAddress`, `userAgent` e `acceptedAt` coletados exclusivamente no back-end. |
| **`ProcessedMessage`** | `processed_messages` | Tabela de idempotência por `wamid` para impedir processamento duplicado de webhooks reenviados pela Meta. |

---

## 🧩 Módulos e Funcionalidades

### 1. Autenticação, Multi-Tenancy e Compliance
- **`AuthModule`, `UserModule` & `TenantModule`:** Autenticação via Passport (`LocalStrategy` + `JwtStrategy`), criação conjunta de usuário e tenant, recuperação/redefinição de senha via SMTP e gerenciamento de múltiplos bots por conta.
- **`AgreementsModule`:** Coleta provas legais no servidor (IP real e User-Agent) no aceite dos Termos de Uso e Política de Privacidade.

### 2. Core WhatsApp, IA & Mídia
- **`WhatsappSessionModule`:** Gestão de sessões oficiais da Meta (Embedded Signup / callback, listagem isolada por usuário, renomeação e proteção contra exclusão de números em uso por um bot ativo).
- **`WebhookModule`:** Recepção e verificação (`META_VERIFY_TOKEN`) dos eventos da Meta, prevenção de duplicidade via `ProcessedMessage`, atualização de status de leitura (`sent`, `delivered`, `read`, `failed`), atualização de janela de 24h e roteamento inteligente entre funis, IA e atendimento humano.
- **`BotActionsModule`:** Controle operacional para atendentes humanos (envio manual de texto/mídia/templates, pausa/retomada do bot, leitura de mensagens, gestão de tags) com **estratégia híbrida de token** (prioriza o token da sessão do cliente com fallback para `WHATSAPP_SYSTEM_TOKEN`).
- **`UtilsModule`:**
  - **`WhatsappService`:** Comunicação direta com a Graph API (`META_API_VERSION`), upload/download de mídia e conversão automática de áudio usando `fluent-ffmpeg` + `@ffmpeg-installer/ffmpeg`.
  - **`GeminiService`:** Integração com `@google/generative-ai` utilizando a chave e o prompt personalizado de cada tenant, com histórico contextual de conversa.
  - **`StorageService`:** Upload para **Cloudflare R2** via `@aws-sdk/client-s3` com nomeação UUID e agendamento de remoção automática após 20 dias.
  - **`CleanupService`:** Tarefa agendada (`@Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)`) que remove mensagens com mais de 30 dias e registros de `ProcessedMessage` com mais de 7 dias.

### 3. CRM, Templates, Campanhas e Tempo Real
- **`ContactModule`, `MessageModule`, `ProductModule` & `DashboardModule`:** CRUD completo de contatos com tags, persistência de mensagens, gestão de produtos/funis e métricas consolidadas.
- **`TemplatesModule`:** Criação, submissão para análise na Meta, sincronização de status e notificação instantânea via Socket.IO (`template:update`) quando um modelo é aprovado ou rejeitado.
- **`CampaignModule`:** Disparo em massa assíncrono enfileirado com **BullMQ + Redis**, protegendo a API principal contra gargalos e respeitando os limites da API oficial.
- **`EventsModule` & `NotificationModule`:** Gateway **Socket.IO** autenticado por JWT organizado em salas por `tenantId` + disparo de **Push Notifications** via Firebase Admin SDK (`fcmToken`).

### 4. Pagamentos, Planos SaaS, Super Admin e Meta CAPI
- **`AsaasModule`, `CheckoutController` & `AsaasWebhookController`:** Criação de clientes e assinaturas no Asaas (Cartão, PIX e Boleto), provisionamento automático da conta, liberação de dias/limites do plano e bloqueio em caso de inadimplência/cancelamento.
- **`KiwifyController`:** Webhook de vendas e assinaturas (mantido em paralelo durante a migração) com criação automática de conta, envio de credenciais por e-mail e *Kill Switch* automático em reembolso/chargeback (`status = BANNED`).
- **`MetaCapiService`:** Envio server-side de eventos de conversão (`Purchase`) para a **Meta Conversions API** na confirmação de pagamentos, independentemente do navegador do cliente.
- **`SaasPlansModule` & `AdminController`:** Gestão global de planos e clientes SaaS protegida pela chave mestra (`ADMIN_SECRET_KEY` via header `painel-adm`).

### 5. Integrações Auxiliares e Roadmap
- **`PrintersModule`:** Integração com gateway externo de impressão térmica (`PRINT_GATEWAY_URL`) para pedidos e testes de impressão.
- **`EmailModule`:** Envio transacional via SMTP (boas-vindas, senha temporária e recuperação de conta).
- **Integrações n8n:** Campos dedicados no tenant (`apiKey`, `webhookUrl`, `n8nWebhookToken`) para disparo de leads e automações externas.

> [!NOTE]
> **🚧 Em Fase de Implementação — `TypebotModule` (Construtor Visual de Fluxos)**
> O módulo `TypebotModule` e os campos `Product.typebotId` e `Contact.typebotSessionId` já estão estruturados no banco e conectados ao `AppModule` para integrar os containers Docker `typebot-builder` e `typebot-viewer` diretamente ao motor de webhook do NestJS. O módulo segue em desenvolvimento ativo para oferecer fluxos visuais *drag-and-drop* embarcados sem expor a infraestrutura subjacente ao cliente final.

---

## 🔌 Principais Endpoints e Webhooks

| Domínio | Rota Base | Descrição | Autenticação |
| :--- | :--- | :--- | :--- |
| **Autenticação** | `/auth/*` | `POST /signup`, `POST /login`, `GET /profile`, `POST /whatsapp/callback`, recuperação de senha | Público / JWT |
| **Sessões WhatsApp** | `/whatsapp-session/*` | Listagem, conexão, renomeação e desvinculação de números oficiais | JWT |
| **Contatos (CRM)** | `/contact/*` | CRUD de contatos e gerenciamento de tags (`PATCH /:id/tags`) | JWT |
| **Ações do Bot & Chat** | `/bot-actions/*` | Contatos ativos, leitura (`POST /:id/read`), envio manual (`POST /:contactId/message`), status IA | JWT |
| **Templates & Campanhas** | `/templates/*`, `/campaign/*` | Gestão de templates Meta e agendamento de disparos em massa (BullMQ) | JWT |
| **Produtos & Funis** | `/product/*` | Catálogo, palavras-chave, `salesFunnel` e `triggeredFunnels` | JWT |
| **Tenants, Perfil & Termos** | `/tenant/*`, `/user/*`, `/agreements/*` | Configurações do bot/IA, token FCM e registro legal de aceite | JWT |
| **Impressoras & Dashboard** | `/printers/*`, `/dashboard/*` | Teste/envio de impressão térmica e métricas operacionais | JWT |
| **Planos & Super Admin** | `/saas-plans/*`, `/admin/*` | Vitrine pública de planos e gestão global administrativa | Público / `painel-adm` |
| **Checkout & Webhooks** | `/checkout`, `/webhook/meta`, `/webhook/asaas`, `/webhook/kiwify` | Contratação SaaS e recepção de eventos oficiais da Meta e gateways | Tokens de Webhook |

---

## 🛠️ Stack Tecnológica

| Camada | Tecnologias |
| :--- | :--- |
| **Runtime & Framework** | Node.js `20+`, NestJS, TypeScript |
| **Banco de Dados & ORM** | PostgreSQL `17`, Prisma ORM |
| **Filas & Tempo Real** | Redis, BullMQ (`@nestjs/bullmq`), Socket.IO + Redis Adapter |
| **WhatsApp & Mídia** | Meta Cloud API (`v24.0`), Axios, `fluent-ffmpeg`, `@ffmpeg-installer/ffmpeg` |
| **Inteligência Artificial** | Google Generative AI SDK (`@google/generative-ai`) |
| **Storage & Notificações** | Cloudflare R2 (`@aws-sdk/client-s3`), Firebase Admin SDK (FCM), SMTP (Nodemailer) |
| **Pagamentos & Marketing** | Asaas API v3, Kiwify Webhooks, Meta Conversions API (CAPI) |
| **Agendamento & Infra** | `@nestjs/schedule`, Docker Compose, PM2, Nginx |

---

## 📁 Estrutura de Pastas

```text
src/
├── admin/                 # Console administrativo global (gestão de clientes e chaves)
├── agreements/            # Registro jurídico de aceite de Termos e Privacidade (IP + User-Agent)
├── asaas/                 # Serviço de comunicação com a API v3 do Asaas
├── auth/                  # Estratégias JWT/Local, guards, login, signup e callback WhatsApp
├── bot-actions/           # Atendimento humano, envio manual, mídia, tags e pausa/retomada da IA
├── campaign/              # Produtores e workers BullMQ para disparo em massa
├── contact/               # CRUD de leads e segmentação por tags
├── dashboard/             # Agregação de métricas do painel
├── email/                 # Serviço SMTP transacional (boas-vindas e redefinição de senha)
├── events/                # Gateway Socket.IO (mensagens, status de entrega, template:update)
├── message/               # Persistência e consulta do histórico de mensagens
├── notification/          # Integração Firebase Admin para Push Notifications (FCM)
├── payment/               # CheckoutController/Service, AsaasWebhook, KiwifyController e MetaCapiService
├── printers/              # Integração com gateway externo de impressão térmica
├── prisma/                # PrismaModule e PrismaService
├── product/               # Catálogo de produtos e estruturação de funis comerciais
├── saas-plans/            # Gestão de planos comerciais e limites dinâmicos
├── templates/             # CRUD e sincronização de templates oficiais da Meta
├── tenant/                # Gestão de empresas/bots, prompts IA e chaves de integração
├── typebot/               # 🚧 Ponte de integração com Typebot Builder/Viewer (em implementação)
├── user/                  # Gestão de usuários e token FCM
├── utils/                 # Serviços utilitários transversais
│   ├── cleanup/           # Cron job de limpeza diária (mensagens 30d e idempotência 7d)
│   ├── gemini/            # Integração Google Gemini AI
│   ├── storage/           # Upload e auto-exclusão no Cloudflare R2 (S3)
│   └── whatsapp/          # Cliente Meta Cloud API + conversão de áudio FFmpeg
├── webhook/               # Motor de recepção de eventos da Meta e orquestração de respostas
├── whatsapp-session/      # Gestão de sessões e números conectados à API Oficial
├── app.module.ts          # Módulo raiz (Config, BullMQ, Schedule e módulos de domínio)
└── main.ts                # Bootstrap da aplicação, CORS e adapters
```

---

## ⚙️ Variáveis de Ambiente (`.env.example`)

Crie um arquivo `.env` na raiz do projeto utilizando o modelo abaixo (nunca versione credenciais reais):

```env
# ==========================================
# SERVIDOR E CORS
# ==========================================
PORT=3000
FRONTEND_URL="http://localhost:5173,https://superfacilitachat.com"

# ==========================================
# BANCO DE DADOS (POSTGRESQL + PRISMA)
# ==========================================
DB_USER="admin"
DB_PASSWORD="change_me"
DB_NAME="superfacilita_db"
DATABASE_URL="postgresql://admin:change_me@127.0.0.1:5433/superfacilita_db?schema=public"

# ==========================================
# REDIS (BULLMQ & SOCKET ADAPTER)
# ==========================================
REDIS_HOST="127.0.0.1"
REDIS_PORT=6379

# ==========================================
# SEGURANÇA & ADMIN
# ==========================================
JWT_SECRET="sua_chave_jwt_segura"
ADMIN_SECRET_KEY="sua_chave_mestra_super_admin"

# ==========================================
# META / WHATSAPP CLOUD API
# ==========================================
META_API_VERSION="v24.0"
META_APP_ID="seu_meta_app_id"
META_APP_SECRET="seu_meta_app_secret"
META_VERIFY_TOKEN="seu_verify_token_webhook"
WHATSAPP_SYSTEM_TOKEN="seu_system_user_token_permanente"

# ==========================================
# META PIXEL & CONVERSIONS API (CAPI)
# ==========================================
META_PIXEL_ID="seu_pixel_id"
META_CAPI_TOKEN="seu_capi_access_token"

# ==========================================
# CLOUDFLARE R2 (STORAGE S3)
# ==========================================
R2_ACCOUNT_ID="seu_account_id_ou_endpoint"
R2_ACCESS_KEY_ID="sua_access_key"
R2_SECRET_ACCESS_KEY="sua_secret_key"
R2_BUCKET_NAME="super-facilita"
R2_PUBLIC_URL="https://seu-dominio-publico.r2.dev"

# ==========================================
# PAGAMENTOS (ASAAS & KIWIFY)
# ==========================================
ASAAS_API_URL="https://sandbox.asaas.com/api/v3"
ASAAS_API_KEY="sua_chave_api_asaas"
ASAAS_WEBHOOK_TOKEN="seu_token_webhook_asaas"
KIWIFY_WEBHOOK_TOKEN="seu_token_webhook_kiwify"

# ==========================================
# E-MAIL TRANSACIONAL (SMTP)
# ==========================================
EMAIL_HOST="smtp.hostinger.com"
EMAIL_PORT=587
EMAIL_USER="suporte@superfacilitachat.com"
EMAIL_PASS="sua_senha_smtp"

# ==========================================
# INTEGRAÇÕES EXTERNAS (N8N & IMPRESSORA)
# ==========================================
N8N_LEAD_WEBHOOK="http://localhost:5678/webhook/leads"
PRINT_GATEWAY_URL="http://localhost:4000/webhook/print"

# ==========================================
# TYPEBOT (EM FASE DE IMPLEMENTAÇÃO)
# ==========================================
TYPEBOT_BUILDER_URL="http://localhost:8080"
TYPEBOT_VIEWER_URL="http://localhost:8081"
TYPEBOT_ENCRYPTION_SECRET="sua_chave_encryption_typebot"
TYPEBOT_ADMIN_EMAIL="admin@superfacilitachat.com"
TYPEBOT_SMTP_HOST="smtp.hostinger.com"
TYPEBOT_SMTP_PORT=587
TYPEBOT_SMTP_USER="suporte@superfacilitachat.com"
TYPEBOT_SMTP_PASS="sua_senha_smtp"
TYPEBOT_SMTP_FROM="Super Facilita Chat <suporte@superfacilitachat.com>"
R2_ACCOUNT_ID_typebot="seu_account_id.r2.cloudflarestorage.com"
R2_ACCESS_KEY_ID_typebot="sua_access_key"
R2_SECRET_ACCESS_KEY_typebot="sua_secret_key"
R2_BUCKET_NAME_typebot="super-facilita"
R2_PUBLIC_URL_typebot="https://seu-dominio-publico.r2.dev"
```

---

## 💻 Como Rodar Localmente

### Pré-requisitos
- **Node.js** `20+` (LTS)
- **Docker** e **Docker Compose** (PostgreSQL + Redis)
- Arquivo `firebase-credentials.json` na raiz do projeto (credenciais de conta de serviço do Firebase Admin — mantido fora do Git por segurança)

### Passo a passo

1. **Clone o repositório e instale as dependências**
   ```bash
   git clone https://github.com/AlexJSMartins/whatsapp-bot-backend.git
   cd whatsapp-bot-backend
   cd backend
   npm install
   ```

2. **Suba a infraestrutura local (PostgreSQL + Redis)**
   ```bash
   docker compose up -d
   ```

3. **Configure o `.env` e gere o banco de dados**
   ```bash
   npx prisma generate
   npx prisma migrate dev
   ```

4. **Inicie a API em modo de desenvolvimento**
   ```bash
   npm run start:dev
   ```

### 📜 Scripts Principais

```bash
npm run start:dev    # Desenvolvimento com hot-reload
npm run build        # Compila o projeto TypeScript para dist/
npm run start:prod   # Executa a versão compilada de produção
npx prisma studio    # Interface visual para inspecionar o PostgreSQL
```

---

## 🚀 Deploy em Produção

A arquitetura de produção opera em **VPS Linux (Ubuntu)** combinando **Docker** (PostgreSQL 17 e Redis), **PM2** (processo `superfacilita-api`) e **Nginx** como proxy reverso com SSL (Certbot) roteando `/api/`, `/socket.io/` e os webhooks oficiais:

```bash
# Atualização em produção
npm install
npx prisma generate
npx prisma migrate deploy
npm run build
pm2 restart superfacilita-api --update-env
```

---

## 👨‍💻 Autor

Desenvolvido por **Alex Soares**

[![Email](https://img.shields.io/badge/E--mail-alexsoares848%40gmail.com-EA4335?style=for-the-badge&logo=gmail&logoColor=white)](mailto:alexsoares848@gmail.com)
[![WhatsApp](https://img.shields.io/badge/Telefone_%2F_WhatsApp-%2B55_(17)_99109--3927-25D366?style=for-the-badge&logo=whatsapp&logoColor=white)](https://wa.me/5517991093927)
[![Site](https://img.shields.io/badge/Site-alexsoares.tech-0A66C2?style=for-the-badge&logo=googlechrome&logoColor=white)](https://alexsoares.tech)
[![Site](https://img.shields.io/badge/Site-superfacilitachat.com-0A66C2?style=for-the-badge&logo=googlechrome&logoColor=orange)](https://superfacilitachat.com)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Perfil-0077B5?style=for-the-badge&logo=linkedin&logoColor=white)](https://linkedin.com/in/alexjsmartins)
[![Google Play](https://img.shields.io/badge/Google_Play-Baixar_App-01875F?style=for-the-badge&logo=googleplay&logoColor=white)](https://play.google.com/store/apps/details?id=br.com.portfolioalex.botwhats)

| Canal | Contato |
| :--- | :--- |
| **🌐 Site** | `https://superfacilitachat.com` |
| **📧 E-mail** | `alexsoares848@gmail.com` |
| **📱 Telefone / WhatsApp** | `+55 (17) 99109-3927` |
| **🌐 Site** | `https://alexsoares.tech` |
| **💼 LinkedIn** | `https://linkedin.com/in/alexjsmartins` |
| **▶️ App Android (Play Store)** | `https://play.google.com/store/apps/details?id=br.com.portfolioalex.botwhats` |

---

## 📄 Licença

Projeto proprietário — **Super Facilita Chat**. Todos os direitos reservados.