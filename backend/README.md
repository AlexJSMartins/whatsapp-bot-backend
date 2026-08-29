# 🚀 Backend API - Plataforma WhatsApp / Chatbot (NestJS)

Este repositório contém o **backend completo da plataforma**, desenvolvido em **NestJS (Node.js + TypeScript)**, responsável por autenticação, multi-tenant, integração com WhatsApp Cloud API, chatbot com IA (Gemini), envio de mensagens manuais e automáticas, upload de arquivos, notificações push e webhooks de pagamento.

A API foi projetada para ser consumida por:

* 🌐 **Frontend Web (React + Vite)**
* 📱 **Aplicativo Mobile (Flutter)**

---

## 🧱 Arquitetura Geral

O projeto segue **arquitetura modular do NestJS**, com separação clara de responsabilidades:

* **Controllers** → Rotas HTTP e orquestração
* **Services** → Regras de negócio
* **Modules** → Encapsulamento por domínio
* **DTOs** → Validação e padronização de dados
* **Strategies / Guards** → Autenticação e segurança
* **Prisma ORM** → Persistência de dados

Estrutura simplificada:

```
src/
├── auth/
├── user/
├── contact/
├── message/
├── bot-actions/
├── utils/
│   ├── whatsapp/
│   ├── gemini/
│   └── storage/
├── events/
├── payment/
├── prisma/
├── app.module.ts
└── main.ts
```

---

## 🔐 Autenticação e Segurança

### Autenticação

* Login baseado em **email e senha**
* Estratégias implementadas:

  * `LocalStrategy` (login)
  * `JwtStrategy` (proteção de rotas)
* Tokens JWT com validade de **7 dias**

### Funcionalidades

* Cadastro de usuário + tenant (multi-tenant)
* Login autenticado
* Rota protegida de perfil

### Rotas principais

```
POST   /auth/signup
POST   /auth/login
GET    /auth/profile
POST   /auth/whatsapp/callback
```

---

## 🧑 Multi-Tenant

Toda a aplicação é **multi-tenant**, garantindo isolamento de dados:

* Cada usuário pertence a um **tenant**
* Todas as consultas sensíveis utilizam `tenantId`
* JWT carrega `tenantId` automaticamente

Isso permite que múltiplas empresas utilizem a plataforma simultaneamente.

---

## 📇 Gestão de Contatos

Módulo responsável pelo gerenciamento de contatos do WhatsApp.

### Funcionalidades

* Criar ou localizar contato automaticamente
* Listar contatos por tenant
* Atualizar dados do contato
* Remover contato
* Gerenciamento de **tags** (add / remove)

### Rotas

```
POST   /contact
GET    /contact
GET    /contact/:id
PATCH  /contact/:id
DELETE /contact/:id
PATCH  /contact/:id/tags
```

---

## 💬 Mensagens

Responsável pelo histórico e persistência de mensagens.

### Funcionalidades

* Criar mensagens (texto, mídia, documentos, áudio)
* Listar mensagens por contato
* Atualizar status da mensagem
* Remover mensagens

Cada mensagem armazena:

* Conteúdo
* Tipo
* Papel (bot ou humano)
* Status de entrega
* Metadados de mídia

---

## 🤖 Bot Actions (Atendimento Humano e Bot)

Módulo responsável pelas ações do bot e atendimento humano.

### Funcionalidades

* Marcar mensagens como lidas
* Listar contatos ativos
* Enviar mensagens manuais
* Alterar status de atendimento
* Atualizar tags do contato

### Rotas

```
GET    /bot-actions/contacts
POST   /bot-actions/:id/read
POST   /bot-actions/:contactId/message
```

---

## 📲 Integração com WhatsApp Cloud API

Módulo responsável pela comunicação direta com a **WhatsApp Cloud API (Meta)**.

### Recursos suportados

* Envio de mensagem de texto
* Envio de imagem
* Envio de áudio
* Envio de documentos
* Upload de mídia para a API da Meta

O módulo lida automaticamente com:

* Tokens por tenant
* `phone_number_id`
* Versionamento da API da Meta

---

## 🧠 Chatbot com IA (Gemini)

Integração com o **Google Gemini** para respostas automatizadas.

### Funcionalidades

* Histórico de conversa
* Prompt de sistema configurável
* Suporte a mensagens multimodais
* Respostas contextuais

Cada tenant pode possuir sua própria chave de API do Gemini.

---

## 📂 Upload e Storage

### Funcionalidades

* Upload de arquivos via multipart/form-data
* Armazenamento em **HostGator (FTP)**
* Geração de URL pública
* Exclusão automática de arquivos temporários

### Rota

```
POST /utils/upload
```

---

## 🔔 Notificações Push (Firebase)

Integração com **Firebase Cloud Messaging (FCM)**.

### Funcionalidades

* Registro de token FCM por usuário
* Envio de notificações por tenant
* Integração direta com app Flutter

Notificações incluem:

* Novo contato
* Nova mensagem
* Eventos de atendimento

---

## 💳 Pagamentos - Webhook Kiwify

Endpoint responsável por receber webhooks da **Kiwify**.

### Funcionalidades

* Validação de token de segurança
* Criação automática de usuário
* Associação ao tenant
* Envio de email transacional

### Rota

```
POST /webhook/kiwify
```

---

## 🖨️ Módulo de Impressão (Microserviço)

Para garantir máxima performance e escalabilidade, o sistema de impressão local dos restaurantes foi separado do núcleo principal (NestJS). Ele funciona em uma arquitetura de **Microserviços** composta por duas peças externas:

1. **Print Gateway (VPS):** Um microserviço ultra-rápido em Express/Socket.io que recebe as ordens de impressão do n8n e roteia para os computadores dos clientes em tempo real.
2. **Print Agent (Local):** Um executável instalado no computador do restaurante que recebe a ordem da nuvem e envia para a impressora térmica via USB/Rede.

**Integração com o Core (NestJS):**
* **Segurança de Socket:** O Gateway de impressão aceita conexões usando a mesma assinatura JWT (`JWT_SECRET`) gerada por este backend. O cliente usa o seu Token JWT no Agente Local para provar sua identidade.
* **Validação de Webhook:** O n8n envia as ordens de impressão para o Gateway. O Gateway, por sua vez, faz uma leitura direta (via `pg` nativo) na tabela `tenants` do nosso PostgreSQL para validar a `x-api-key`.
* **Sem Sincronização Necessária:** Se um cliente for bloqueado (`STATUS = CANCELED`) neste backend, a impressão dele no Gateway para de funcionar no mesmo milissegundo, pois o banco de dados é compartilhado.

## 🌐 WebSockets e Eventos

Utiliza **Socket.IO (NestJS Gateway)** para:

* Atualizações em tempo real
* Mensagens instantâneas
* Sincronização entre Web e Mobile

---

## 🛠️ Tecnologias Utilizadas

* **Node.js**
* **NestJS**
* **TypeScript**
* **Prisma ORM**
* **JWT / Passport**
* **WhatsApp Cloud API**
* **Google Gemini AI**
* **Firebase Cloud Messaging**
* **Socket.IO**
* **FTP (HostGator)**

---

## ▶️ Executando o Projeto

```bash
npm install
npm run start:dev
```

### Testes

```bash
npm run test
```

---

## 📌 Características Técnicas

* Arquitetura escalável
* Multi-tenant real
* API REST segura
* Integração com serviços externos
* Pronto para Web e Mobile

---

## 👨‍💻 Autor

**Alex Soares**
Desenvolvedor Full Stack focado em APIs escaláveis, integrações com WhatsApp, IA e aplicações Web & Mobile.

---

🚀 Este backend é o núcleo de uma plataforma completa de atendimento via WhatsApp, preparada para escala, múltiplos clientes e integração com inteligência artificial.
