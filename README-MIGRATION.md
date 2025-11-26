🤖 ChatSaaS - Back-end (Nest.js + PostgreSQL)

Bem-vindo ao repositório do back-end do ChatSaaS! Este projeto foi construído para ser a espinha dorsal de uma plataforma de atendimento multi-tenant (vários clientes) integrada com WhatsApp e Inteligência Artificial.

Se você está chegando agora, este guia vai te ajudar a entender onde tudo está e como mexer no código sem medo.

🛠 Tecnologias Usadas

Nest.js: O framework principal (nosso "esqueleto").

TypeScript: A linguagem (JavaScript com superpoderes/tipagem).

Prisma: Nossa ferramenta para falar com o Banco de Dados.

PostgreSQL: O banco de dados onde guardamos tudo.

Socket.io: Para comunicação em tempo real com o front-end.

Axios: Para fazer requisições HTTP (chamar a API do WhatsApp).

📂 Estrutura de Pastas (Onde as coisas moram)

Dentro da pasta src/, tudo está organizado por Módulos (funcionalidades). Cada pasta é como uma "peça de Lego" do sistema.

🧱 Módulos Principais

auth/: Cuida do Login e Cadastro. Gera os tokens de segurança (JWT).

tenant/: Gerencia as "Empresas" (Clientes do nosso SaaS).

user/: Gerencia os usuários que logam no painel (Admin, Atendentes).

contact/: Gerencia os clientes finais (pessoas que mandam msg no WhatsApp).

message/: Cuida do histórico de mensagens (texto, áudio, imagem).

product/: Gerencia os Funis de Venda e Produtos que o bot oferece.

🧠 O Cérebro do Bot

webhook/: A pasta mais importante para o Bot.

webhook.controller.ts: É a "porta de entrada". Recebe as mensagens da Meta (WhatsApp).

webhook.service.ts: É o "cérebro". Decide o que fazer com a mensagem (salvar, chamar a IA, disparar um funil, etc.).

🎛️ A API do Painel

bot-actions/: A pasta mais importante para o Front-end.

Aqui ficam as rotas que o painel usa para mandar mensagens (sendMessage), pausar o bot (toggleStatus), ver conversas, etc.

🛠️ Ferramentas Úteis (Utils)

utils/: Serviços auxiliares que qualquer módulo pode usar.

whatsapp/: Funções prontas para enviar texto, imagem, áudio, etc.

gemini/: Conexão com a IA do Google.

storage/: Upload de arquivos para o HostGator (FTP).

⚡ Tempo Real

events/: Configuração do WebSocket para avisar o front-end quando chega mensagem nova.

🚀 Como Rodar o Projeto

1. Instalação

Certifique-se de ter o Node.js instalado. Na pasta backend, rode:

npm install


2. Configuração do Banco (Prisma)

Você precisa de um banco PostgreSQL rodando.

Crie um arquivo .env na raiz (copie do .env.example se tiver).

Preencha a DATABASE_URL com seus dados de conexão.

Rode as migrações para criar as tabelas:

npx prisma migrate dev


3. Iniciar o Servidor

npm run start:dev


O servidor rodará em http://localhost:3000.

🎓 Guia Rápido: "Como eu faço para..."

"...Criar uma nova tabela no banco?"

Abra o arquivo prisma/schema.prisma.

Adicione seu novo model MinhaTabela { ... }.

No terminal, rode: npx prisma migrate dev --name criei_minha_tabela.

Pronto! O banco foi atualizado e o Prisma gerou os tipos.

"...Criar uma nova rota na API?"

Se for algo relacionado a uma funcionalidade existente (ex: Produto), vá na pasta product/.

Controller (product.controller.ts): Defina a rota (ex: @Get('novo-endpoint')).

Service (product.service.ts): Crie a função com a lógica.

Controller: Chame a função do service.

Se for uma funcionalidade totalmente nova:

nest generate resource nome-da-funcionalidade --no-spec


"...Mudar a lógica de como o bot responde?"

Vá em src/webhook/webhook.service.ts.
Procure a função processMessage. É lá que o bot decide se usa um funil ou chama a IA.

"...Mudar como a IA se comporta?"

A IA recebe um "Prompt do Sistema" que vem do banco de dados (Tenant).
Para mudar o comportamento padrão no código, olhe a função processMessage em src/webhook/webhook.service.ts, onde montamos a variável finalSystemPrompt.

⚠️ Regras de Ouro (Não Quebre o Sistema!)

Nunca edite o banco na mão: Sempre use o schema.prisma e rode migrate.

Cuidado com o fromMe: Nós removemos esse campo. Use role: 'USER' (cliente) ou role: 'MODEL' (bot/nós).

Variáveis de Ambiente: Nunca suba o arquivo .env para o GitHub. Ele contém senhas!

Uploads: O Nest.js não salva arquivos locais. Sempre use o StorageService para subir para o HostGator e salve apenas a URL no banco.

🐞 Debugando

Se algo der errado:

Olhe o terminal onde o npm run start:dev está rodando. O Nest.js mostra erros bem detalhados.

Use console.log('AQUI', variavel) para entender o que está acontecendo.

Bom código! 🚀