Bot de Vendas WhatsApp com IA (Gemini)

Este projeto é um bot de WhatsApp multi-tenant (capaz de atender múltiplas empresas/números) construído em Node.js, Express e TypeScript. Ele se integra à API Oficial do WhatsApp (Meta) e utiliza o Google Gemini para inteligência artificial e o Firebase Firestore como banco de dados.

O bot é projetado para atuar como um assistente de vendas, guiando clientes por funis de venda pré-definidos, respondendo a dúvidas com IA e permitindo que atendentes humanos assumam a conversa através de um painel de CRM.

🚀 Funcionalidades Principais

    Arquitetura Multi-Tenant: O sistema identifica o "inquilino" (empresa) com base no número de telefone que recebeu a mensagem.

    Funis de Venda Automatizados: Executa sequências de mensagens (texto, áudio, imagens, documentos) baseadas em produtos e gatilhos de palavras-chave.

    Integração com Gemini (IA):

        Utiliza o gemini-2.5-flash para responder dúvidas que não são cobertas pelos funis.

        Capaz de processar mensagens de áudio do usuário, enviando o áudio diretamente para a IA.

    Integração com Painel CRM:

        Permite pausar/reativar o bot por conversa (/conversation/:userId/status).

        Permite que um humano envie mensagens de texto (/message) e mídias (/media).

        Gerenciamento de Tags por conversa (/conversation/:conversationId/tags).

    Idempotência: Garante que mensagens duplicadas enviadas pelo webhook da Meta não sejam processadas mais de uma vez (usando a coleção processed_messages).

    Simulação de Atendimento: Inclui delays e simulação de "digitando..." ou "gravando áudio..." para tornar a interação mais natural.

    Upload de Mídia:

        Salva mídias enviadas pelo painel (via multer) em um servidor FTP (HostGator) usando basic-ftp.

        Auto-Delete: Arquivos enviados para o FTP são automaticamente deletados após 20 dias para economizar espaço.

    Reprocessamento de Mensagens: (Inferido de index.ts) Possui um job agendado para reprocessar mensagens que ficaram pendentes.

⚙️ Arquitetura e Tecnologias

    Backend: Node.js, Express, TypeScript

    Banco de Dados: Google Firebase Firestore (NoSQL)

    IA (Inteligência Artificial): Google Gemini (via @google/generative-ai)

    API do WhatsApp: Meta Graph API (via axios)

    Upload de Mídia (Painel): multer (para processamento) e basic-ftp (para upload em servidor FTPS)

    Variáveis de Ambiente: dotenv

    CORS: cors (para permitir acesso do painel/frontend)

🧠 Fluxo Principal de Processamento (Webhook)

    Recebimento: A Meta envia um evento para POST /webhook.

    Idempotência: O whatsapp.controller verifica se o ID da mensagem (wamid) já existe na coleção processed_messages do Firestore. Se sim, ignora o evento.

    Marcação: O wamid é salvo imediatamente no Firestore para evitar processamento duplicado.

    Identificação do Tenant: O sistema busca na coleção whatsapp_numbers para descobrir a qual tenantId o número de telefone (phoneNumberId) pertence.

    Criação da Conversa: Um ID de conversa único é gerado (ex: tenantSaviora_5511...).

    Tratamento de Mídia (Usuário):

        Áudio: O áudio é baixado da Meta, enviado para o servidor FTP (HostGator) e seu conteúdo em Base64 é preparado para o Gemini.

        Outras Mídias (Imagem, Vídeo, Doc): O bot responde com uma mensagem padrão informando que não pode processar aquele tipo de mídia no momento, logo sera implementado a função para enviar essas midias para o Gemini processar e responder..

    Carregamento de Estado: O bot.controller (processMessage) é acionado. Ele busca:

        conversationState (histórico, status atual, etc.) da coleção conversations.

        tenantConfig (prompt do Gemini, nome do bot) da coleção tenants.

        tenantProducts (produtos e seus funis) da subcoleção tenants/{id}/products.

    Máquina de Estados (O Cérebro):

        Status PAUSED? Se sim, salva a mensagem do usuário como "pendente" e encerra.

        Funil Principal? Se a mensagem ativa um produto (findProductByKeywords) e o funil principal (mainFunnelExecuted) ainda não rodou, o executeFunnel é disparado.

        Gatilhos Dinâmicos? Se o funil principal já rodou, ele verifica se a mensagem do usuário bate com algum triggeredFunnels (ex: "preço", "entrega"). Se bater, executa o mini-funil correspondente.

        Fallback (Gemini): Se nenhum funil for ativado, a mensagem (texto ou áudio) é enviada ao Gemini, junto com o histórico e o prompt do sistema (personalizado para o tenant).

    Resposta: A resposta (do funil ou do Gemini) é enviada ao usuário via whatsapp.service.

🗃️ Estrutura do Banco de Dados (Firestore)

A aplicação utiliza 4 coleções principais:

    conversations

        ID do Documento: {tenantId}_{userId} (ex: saviora_5511999998888)

        Conteúdo: Armazena o ConversationState completo, incluindo:

            botStatus: 'ACTIVE' ou 'PAUSED' (controlado pelo painel).

            status: O estado atual do funil (ex: 'WAITING_GEMINI', 'IN_FUNNEL').

            currentProductId: O ID do produto que está sendo discutido.

            mainFunnelExecuted: true/false.

            tags: Um array de strings (ex: ["lead_quente", "comprou"]).

            history: Um array (HistoryMessage[]) com todo o histórico da conversa (tanto do usuário quanto do bot).

    tenants

        ID do Documento: {tenantId} (ex: saviora)

        Conteúdo: Configurações globais do "inquilino".

            botName: "Ana"

            companyName: "Saviora"

            geminiPromptTemplate: O prompt de sistema usado pela IA.

        Subcoleção: products

            Contém os documentos de cada produto, que por sua vez contêm os funis (salesFunnel e triggeredFunnels).

    whatsapp_numbers

        ID do Documento: {phoneNumberId} (O ID do número de telefone fornecido pela Meta)

        Conteúdo: Mapeia o número para um tenant.

            tenantId: "saviora"

    processed_messages

        ID do Documento: {wamid} (O ID da mensagem do WhatsApp)

        Conteúdo: Usado apenas para controle de idempotência.

            processedAt: Timestamp.

🔌 API Endpoints (Rotas)

Todas as rotas são prefixadas pelo Express (whatsapp.routes.ts).

Método	Rota	    Descrição
GET	    /webhook	Meta (Verificação): Usado pela Meta para verificar a autenticidade do webhook.

POST	/webhook	Meta (Eventos): O endpoint principal que recebe todas as mensagens e eventos do WhatsApp.

POST	/message	CRM: Envia uma mensagem de texto manual (humano) para um usuário.

POST	/media	    CRM: Envia uma mensagem de mídia (imagem, doc, áudio) manual (humano).

POST	/conversation/:userId/status	CRM: Pausa (PAUSED) ou reativa (ACTIVE) o bot para um usuário específico.

GET	    /contact/:userId	CRM: Busca o nome e a foto de perfil do usuário na API da Meta.

POST	/conversation/:conversationId/tags	CRM: Adiciona ou remove uma tag de uma conversa.

🛠️ Configuração e Instalação

    1.Clonar o repositório:

        git clone [URL_DO_SEU_REPOSITORIO]
        cd [NOME_DO_PROJETO]

    2.Instalar dependências:
        npm install

    3.Credenciais do Firebase:

        Obtenha seu arquivo de credenciais JSON no console do Firebase.

        Configure a variável de ambiente GOOGLE_APPLICATION_CREDENTIALS no seu servidor para apontar para o caminho deste arquivo, ou defina seu conteúdo como a variável.

    4. Variáveis de Ambiente (.env) Crie um arquivo .env na raiz do projeto com as seguintes variáveis:

        # Porta do Servidor
        PORT=3000

        # Credenciais da Meta (Facebook)
        META_API_VERSION=v19.0
        META_ACCESS_TOKEN=SEU_TOKEN_DE_ACESSO_PERMANENTE
        META_VERIFY_TOKEN=SEU_TOKEN_DE_VERIFICACAO_DO_WEBHOOK
        WHATSAPP_PHONE_NUMBER_ID=O_ID_DO_SEU_NUMERO_DE_TELEFONE

        # Chave da API do Google Gemini
        GEMINI_API_KEY=SUA_CHAVE_DE_API_DO_GEMINI

        # Credenciais do Google (Firebase)
        # (Obrigatório para o Render)
        GOOGLE_APPLICATION_CREDENTIALS=./caminho/para/firebase-credentials.json

        # Credenciais do Servidor FTP (HostGator) para Upload de Mídia
        HG_HOST=ftp.seudominio.com
        HG_PORT=21
        HG_USER=seu_usuario_ftp
        HG_PASSWORD=sua_senha_ftp
        HG_PUBLIC_URL=https://seudominio.com/uploads

   
    5.Rodar a Aplicação:

        Desenvolvimento (com hot-reload):
        
        npm run dev

    .Produção (Hospedado no Render): O Render usará os scripts build e start.

        # 1. Compilar o TypeScript para JavaScript
            
            npm run build

        # 2. Iniciar o servidor de produção
            
            npm run start


🚀 Demonstração ao Vivo

Para testar o bot em funcionamento como cliente, basta enviar uma mensagem de WhatsApp para o número:

+55 17 99268-4449

    ⚠️ Atenção! Este bot está rodando no servidor com produtos e links de pagamento reais. Se você prosseguir com uma compra, ela será processada de verdade e você receberá o produto. (Não é um ambiente de testes! 😄)

