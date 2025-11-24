// backend/src/webhook/webhook.service.ts
import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { GeminiService } from 'src/utils/gemini/gemini.service';
import { StorageService } from 'src/utils/storage/storage.service';
import { WhatsappService } from 'src/utils/whatsapp/whatsapp.service';
import { MessagePart } from 'src/utils/bot.types';
import { Contact, Product, Tenant, Message } from '@prisma/client';
import { Content } from '@google/generative-ai';
import { EventsGateway } from 'src/events/events.gateway';
import { Express } from 'express'; // Para o mock do Multer

// =======================================================
// TIPOS E INTERFACES (Migrados do seu código antigo)
// =======================================================
type TenantConfig = Tenant;
type ConversationState = Contact & { messages?: Message[] };

@Injectable()
export class WebhookService {
  constructor(
    private prisma: PrismaService,
    private geminiService: GeminiService,
    private storageService: StorageService,
    private whatsappService: WhatsappService,
    private eventsGateway: EventsGateway,
  ) {}

  // =================================================================
  // MÉTODO PÚBLICO: processWebhookEvent
  // =================================================================
  async processWebhookEvent(body: any) {
    if (body.object !== 'whatsapp_business_account' || !body.entry) return;

    try {
      const change = body.entry[0].changes[0];
      if (change.field !== 'messages' || !change.value.messages) return;

      const message = change.value.messages[0];
      const phoneNumberFromMeta = change.value.metadata.phone_number_id;
      if (!phoneNumberFromMeta) return;
      const phoneNumberId = String(phoneNumberFromMeta);

      const from = message.from; 
      const wamid = message.id;

      // --- 1. IDEMPOTÊNCIA ---
      if (!wamid) return;
      const alreadyProcessed = await this.prisma.processedMessage.findUnique({ where: { wamid } });
      if (alreadyProcessed) return;
      await this.prisma.processedMessage.create({ data: { wamid } });

      // --- 2. BUSCA DO TENANT ---
      const tenantConfig = await this.prisma.tenant.findUnique({ where: { phoneNumberId: phoneNumberId } });

      if (!tenantConfig || !tenantConfig.metaAccessToken || !tenantConfig.phoneNumberId) {
        console.error(`[CRÍTICO] Tenant incompleto para Phone ID: ${phoneNumberId}.`);
        return; 
      }

      const tenantId = tenantConfig.id;
      // Marca como lida
      await this.whatsappService.markMessageAsRead(wamid, tenantConfig.metaAccessToken, phoneNumberId);

      // --- 3. ENCONTRA OU CRIA O CONTATO ---
      const contactData = change.value.contacts?.[0];
      const contactName = contactData?.profile?.name || from;
      
      const contact = await this.prisma.contact.upsert({
        where: { tenantId_waId: { tenantId, waId: from } },
        create: {
          waId: from,
          name: contactName,
          tenantId: tenantId,
          lastMessageAt: new Date(),
          status: 'WAITING_GEMINI',
          botStatus: 'ACTIVE',
        },
        update: { name: contactName, lastMessageAt: new Date() },
        include: { messages: { orderBy: { timestamp: 'asc' }, take: 20 } },
      });

      // --- 4. VERIFICA O STATUS DO BOT ---
      if (contact.botStatus === 'PAUSED') {
        console.log(`Bot PAUSADO para ${contact.id}. Salvando...`);
        
        // 👇👇👇 🔴 CORREÇÃO 1 COMEÇA AQUI (Substitua o bloco antigo de pausa por este) 👇👇👇
        // O motivo: Mesmo pausado, precisamos baixar a mídia se for áudio/imagem para o painel mostrar.
        const processedMsg = await this.handleIncomingMessageContent(message, tenantConfig, contact.id);
        
        if (processedMsg) {
             await this.saveMessage(contact.id, 'USER', processedMsg);
        }
        return; 
        // 👆👆👆 🔴 CORREÇÃO 1 TERMINA AQUI 👆👆👆
      }

      // 👇👇👇 🔴 CORREÇÃO 2 COMEÇA AQUI (Substitua TODO O PASSO 5 antigo por este bloco) 👇👇👇
      // --- 5. PROCESSA O CONTEÚDO (Unificado) ---
      
      // Chamamos a nova função que sabe baixar midias
      const userMessage = await this.handleIncomingMessageContent(message, tenantConfig, contact.id);
      let triggerFunnelNow = false;

      if (!userMessage) {
        console.log(`[${tenantId}] Mensagem ignorada ou tipo desconhecido.`);
        return;
      }

      // Salva no banco (AGORA COM URL CORRETA SE FOR MÍDIA)
      const savedUserMessage = await this.saveMessage(contact.id, 'USER', userMessage);

      // Verifica se é uma resposta de lista interativa (gatilho de funil)
      if (message.type === 'interactive' && message.interactive?.type === 'list_reply') {
          const selectedId = message.interactive.list_reply.id;
          const productId = selectedId.replace('product_', '');
          
          await this.prisma.contact.update({
            where: { id: contact.id },
            data: { currentProductId: productId, status: 'IN_FUNNEL', mainFunnelExecuted: false },
          });
          triggerFunnelNow = true;
      }
      // 👆👆👆 🔴 CORREÇÃO 2 TERMINA AQUI 👆👆👆

      // --- 6. CHAMA O "CÉREBRO" ---
      // (Mantido igual, mas agora recebe o userMessage processado corretamente)
      if (userMessage || triggerFunnelNow) {
        await this.processMessage(
          tenantConfig,
          contact,
          userMessage!, 
          savedUserMessage,
          triggerFunnelNow,
        );
      } 

    } catch (error) {
      console.error('Erro CRÍTICO no processWebhookEvent:', error);
    }
  }

  // 👇👇👇 🔴 CORREÇÃO 3: NOVA FUNÇÃO (COLE ISTO ENTRE O processWebhookEvent E O processMessage) 👇👇👇
  // Esta é a função mágica que conserta o "mediaUrl: null"
  private async handleIncomingMessageContent(
    message: any, 
    tenantConfig: TenantConfig,
    contactId: string
  ): Promise<MessagePart | null> {
    
    const msgType = message.type;

    // A. Texto
    if (msgType === 'text') {
      return { type: 'text', text: message.text.body };
    }

    // B. Interativos (Botões/Listas)
    if (msgType === 'interactive') {
       if (message.interactive.type === 'list_reply') {
         return { type: 'text', text: message.interactive.list_reply.title };
       }
       if (message.interactive.type === 'button_reply') {
         return { type: 'text', text: message.interactive.button_reply.title };
       }
       return null;
    }

    // C. Mídias (Audio, Imagem, Video, Documento)
    const mediaTypes = ['audio', 'image', 'video', 'document', 'sticker'];
    
    if (mediaTypes.includes(msgType)) {
      console.log(`[MEDIA] Processando ${msgType}...`);
      
      const mediaObj = message[msgType];
      if (!mediaObj || !mediaObj.id) return null;

      const mediaId = mediaObj.id;
      let mimeType = mediaObj.mime_type || 'application/octet-stream';
      let publicUrl = '';
      let base64Data = ''; 

      try {
        // 1. Pega URL da Meta
        const mediaInfo = await this.whatsappService.getMediaUrl(
            mediaId, 
            tenantConfig.metaAccessToken!
        );
        mimeType = mediaInfo.mimeType || mimeType;

        // 2. Baixa o arquivo (Buffer)
        const fileBuffer = await this.whatsappService.downloadMedia(
            mediaInfo.url, 
            tenantConfig.metaAccessToken!
        );

        // 3. Prepara para upload no HostGator
        const ext = mimeType.split('/')[1]?.split(';')[0] || 'bin';
        const fileName = `${contactId}-${Date.now()}-received.${ext}`;

        // Se for áudio, guardamos base64 (opcional para IA futura)
        if (msgType === 'audio') {
           base64Data = fileBuffer.toString('base64');
        }

        const mockFile: Express.Multer.File = {
            fieldname: 'file',
            originalname: fileName,
            encoding: '7bit',
            mimetype: mimeType,
            size: fileBuffer.length,
            buffer: fileBuffer
        } as Express.Multer.File;

        // 4. Upload FTP (O passo crucial que faltava)
        publicUrl = await this.storageService.uploadFileToHostGator(mockFile);
        console.log(`[MEDIA] Salvo no FTP: ${publicUrl}`);

      } catch (err) {
        console.error(`[MEDIA] Erro ao baixar/salvar:`, err);
        // Não retorna null para não travar o fluxo, mas o link ficará vazio
      }

      return {
        type: msgType, 
        text: `[${msgType} recebido]`, 
        mediaUrl: publicUrl, // <--- AQUI A CORREÇÃO FINAL
        mimeType: mimeType,
        rawData: base64Data || undefined
      };
    }

    return null;
  }
  // 👆👆👆 🔴 CORREÇÃO 3 TERMINA AQUI 👆👆👆
  // =================================================================
  // MÉTODO PRIVADO: processMessage
  // (Substitui o seu antigo 'bot.controller.ts')
  // Este é o "Cérebro" do Bot.
  // =================================================================
  private async processMessage(
    tenantConfig: TenantConfig,
    conversationState: ConversationState,
    userMessage: MessagePart,      // <-- O objeto ORIGINAL com rawData
    savedUserMessage: Message,     // <-- O objeto SALVO com o ID
    triggerFunnelNow: boolean,
  ) {
    const userId = conversationState.waId; // O 'from' do cliente
    const conversationId = conversationState.id; // O ID do nosso 'Contact'

    const phoneNumberId = tenantConfig.phoneNumberId!;
    const tenantAccessToken = tenantConfig.metaAccessToken!;
    const geminiApiKey = tenantConfig.geminiApiKey!;

    try {
      // --- 1. BUSCA PRODUTOS (Substitui getProductsForTenant) ---
      const tenantProducts = await this.prisma.product.findMany({
        where: { tenantId: tenantConfig.id },
      });

      // --- 2. LÓGICA DE STATUS E PRODUTO ---
      let product = tenantProducts.find(
        (p) => p.id === conversationState.currentProductId,
      );
      let actionTaken = false;

      // Se não tem produto, tenta encontrar por keyword
      if (!product) {
        const matchedProduct = this.findProductByKeywords(
          userMessage.text,
          tenantProducts,
        );
        if (matchedProduct) {
          console.log(
            `[${conversationId}] Produto ${matchedProduct.name} encontrado!`,
          );
          product = matchedProduct;
          const updatedContact = await this.prisma.contact.update({
            where: { id: conversationId },
            data: {
              currentProductId: matchedProduct.id,
              status: 'IN_FUNNEL',
            },
          });
          conversationState.currentProductId = updatedContact.currentProductId;
          conversationState.status = updatedContact.status;
        }
      }

      // --- 3. LÓGICA DO FUNIL PRINCIPAL ---
      if (
        product &&
        conversationState.status === 'IN_FUNNEL' &&
        !conversationState.mainFunnelExecuted
      ) {
        console.log(`[${conversationId}] Iniciando funil principal...`);
        const salesFunnel = product.salesFunnel as any[];

        if (salesFunnel && salesFunnel.length > 0) {
          const introText = `Oiê, tudo bem? 🥰 Sou a ${
            tenantConfig.botName || 'Bruna'
          }, consultora especialista da ${
            tenantConfig.companyName || 'Saviora'
          }! ... (Seu texto de intro aqui) ... sobre ${product.name} 😊`;

          
          await this.whatsappService.sendTextMessage(
            userId,
            introText,
            tenantAccessToken,
            phoneNumberId,     
          );
          await this.saveMessage(conversationId, 'MODEL', {
            type: 'text',
            text: introText,
          });

          await new Promise((resolve) => setTimeout(resolve, 2500));

          await this.executeFunnel(
            userId,
            conversationId,
            salesFunnel,
            conversationState,
            tenantAccessToken, // <-- Passa a variável corrigida
            phoneNumberId,     // <-- Passa a variável corrigida
          );

          await this.prisma.contact.update({
            where: { id: conversationId },
            data: { status: 'WAITING_GEMINI', mainFunnelExecuted: true },
          });

          await this.prisma.message.update({
            where: { id: savedUserMessage.id },
            data: { status: 'respondido' },
          });
          actionTaken = true;
        } else {
          console.warn(`[${conversationId}] Funil principal vazio.`);
          await this.prisma.contact.update({
            where: { id: conversationId },
            data: { status: 'WAITING_GEMINI', mainFunnelExecuted: true },
          });
        }
      }

      // --- 4. LÓGICA DE GATILHOS (TriggeredFunnels) ---
      const triggeredFunnels = product?.triggeredFunnels as any[];
      if (!actionTaken && triggeredFunnels && triggeredFunnels.length > 0) {
        for (const trigger of triggeredFunnels) {
          if (
            trigger.trigger_keywords?.some((kw: string) =>
               kw && userMessage.text.toLowerCase().includes(kw.toLowerCase()),
            )
          ) {
            actionTaken = true;
            console.log(`[${conversationId}] Gatilho dinâmico acionado!`);
            if (trigger.funnel && trigger.funnel.length > 0) {
              await this.executeFunnel(
                userId,
                conversationId,
                trigger.funnel,
                conversationState,
                tenantAccessToken, // <-- Passa a variável corrigida
                phoneNumberId,     // <-- Passa a variável corrigida
              );
            }
            await this.prisma.contact.update({
              where: { id: conversationId },
              data: { status: 'WAITING_GEMINI' },
            });
            await this.prisma.message.update({
              where: { id: savedUserMessage.id },
              data: { status: 'respondido' },
            });
            break;
          }
        }
      }

      // --- 5. LÓGICA DO GEMINI (Fallback) ---
      if (!actionTaken) {
        console.log(`[${conversationId}] Acionando a IA...`);

        if (!geminiApiKey) {
          console.error(`[${conversationId}] ERRO: Tenant sem geminiApiKey. Fallback da IA falhou.`);
          // (Opcional: envie uma msg de erro padrão se a IA for obrigatória)
          // await this.whatsappService.sendTextMessage(userId, "Estou com problemas...", ...);
          return; // Para a execução
        }

        const historyForGemini: Content[] = (
          conversationState.messages || []
        ).map((msg: Message): Content => ({
          role: msg.role === 'USER' ? 'user' : 'model',
          parts: [{ text: msg.body }],
        }));

        const productData = this.buildProductDataString(product);
        const finalSystemPrompt =
          tenantConfig.geminiPromptTemplate
            ?.replace(/\${botName}/g, tenantConfig.botName || 'Assistente')
            .replace(/\${companyName}/g, tenantConfig.companyName || 'nossa empresa')
            .replace(/\${clientName}/g, conversationState.name || 'cliente')
            .replace(/\${productData}/g, productData)
            .replace(/\${salesPageUrl}/g, tenantConfig.salesPageUrl || '') ||
          'Você é um assistente prestativo.';
        
        const geminiMessage: MessagePart = {
          type: (savedUserMessage.type as MessagePart['type']) || 'text',
          text: userMessage.text,
          mediaUrl: userMessage.mediaUrl || undefined,
          mimeType: userMessage.mimeType || undefined,
          rawData: userMessage.rawData || undefined,
          // rawData: (precisamos buscar o base64 se for áudio, ou salvar no 'saveMessage')
        };

        const botResponseText = await this.geminiService.getGeminiResponse(
          finalSystemPrompt,
          historyForGemini,
          geminiMessage,
          geminiApiKey, // <-- Usa a variável corrigida
          
        );

        if (botResponseText && botResponseText.trim() !== '') {
          await this.whatsappService.sendTextMessage(
            userId,
            botResponseText,
            tenantAccessToken, // <-- Usa a variável corrigida
            phoneNumberId,     // <-- Usa a variável corrigida
          );
          await this.saveMessage(conversationId, 'MODEL', {
            type: 'text',
            text: botResponseText,
          });
          await this.prisma.message.update({
            where: { id: savedUserMessage.id },
            data: { status: 'respondido' },
          });
        } else {
          console.error(`[${conversationId}] ERRO: Gemini retornou resposta vazia.`);
          await this.whatsappService.sendTextMessage(
            userId,
            "Desculpe, não consegui processar. Poderia tentar de novo?",
            tenantAccessToken, // <-- Usa a variável corrigida
            phoneNumberId,     // <-- Usa a variável corrigida
          );
        }
      }
    } catch (error) {
      console.error(
        `❌ Erro CRÍTICO no processMessage ${conversationId}:`,
        error,
      );
      try {
        await this.whatsappService.sendTextMessage(
          userId,
          'Desculpe, ocorreu um erro inesperado. Tente novamente.',
          tenantAccessToken, // <-- Usa a variável corrigida
          phoneNumberId,     // <-- Usa a variável corrigida
        );
      } catch (sendError) {
        console.error(`[${conversationId}] Falha ao enviar msg de erro:`, sendError);
      }
    }
  }

  // =================================================================
  // MÉTODO PRIVADO: executeFunnel
  // (Substitui o seu antigo 'executeFunnel' no bot.controller)
  // =================================================================
  private async executeFunnel(
    userId: string,
    conversationId: string,
    steps: any[],
    conversationState: ConversationState,
    tenantAccessToken: string, // <-- Já vem corrigido (não nulo)
    phoneNumberId: string,   // <-- Já vem corrigido (não nulo)
  ) {
    console.log(`[${conversationId}] Executando funil...`);
    const stepsToExecute = steps.sort((a, b) => (a.step || 0) - (b.step || 0));

    const replacePlaceholders = (text: string): string => {
      if (!text) return '';
      const nameToUse = conversationState.name || 'você';
      return text.replace(/\${userName}/g, nameToUse);
    };

    for (const step of stepsToExecute) {
      let messagePayload: MessagePart;

      try {
        // --- 1. Simulação de digitação ---
        let action = 'digitando';
        let baseDelay = 2500;
        if (step.type === "audio" && step.audio_url) { action = "gravando áudio"; baseDelay = 5000; }
        else if (step.type === "text") { const content = step.text_fallback || step.content || ""; const lengthFactor = Math.min(content.length / 30, 6); baseDelay = 1500 + lengthFactor * 500; }
        else if (["image", "video", "document"].includes(step.type)) { action = "enviando mídia"; baseDelay = 3500; }
        
        console.log(`[SIMULAÇÃO] ${action} para ${userId}...`);
        await new Promise((resolve) =>
          setTimeout(resolve, Math.max(step.delayBefore || baseDelay, 1500)),
        );

        // --- 2. Envio da Mensagem ---
        if (step.type === 'audio' && step.audio_url) {
          await this.whatsappService.sendAudioMessage(
            userId,
            step.audio_url,
            tenantAccessToken,
            phoneNumberId,
          );
          messagePayload = {
            type: 'audio',
            text: replacePlaceholders(step.text_fallback || `[Áudio]`),
            mediaUrl: step.audio_url,
          };
        } else if (step.type === 'image' && step.content) {
          const caption = replacePlaceholders(step.caption || '');
          await this.whatsappService.sendImageMessage(
            userId,
            step.content,
            caption,
            tenantAccessToken,
            phoneNumberId,
          );
          messagePayload = {
            type: 'image',
            text: caption || `[Imagem]`,
            mediaUrl: step.content,
          };
        } else if (step.type === 'document' && step.content) {
          const fileName = replacePlaceholders(step.fileName || 'Documento.pdf');
          await this.whatsappService.sendDocumentMessage(
            userId,
            step.content,
            fileName,
            tenantAccessToken,
            phoneNumberId,
          );
          messagePayload = {
            type: 'document',
            text: `[Documento: ${fileName}]`,
            mediaUrl: step.content,
          };
        } else if (step.type === 'video' && step.content) {
          const caption = replacePlaceholders(step.caption || '');
          await this.whatsappService.sendVideoMessage(
            userId,
            step.content,
            caption,
            tenantAccessToken,
            phoneNumberId,
          );
          messagePayload = {
            type: 'video',
            text: caption || `[Vídeo]`,
            mediaUrl: step.content,
          };
        } else {
          // Fallback para 'text'
          const content = step.text_fallback || step.content;
          if (!content) continue;
          const processedContent = replacePlaceholders(content);
          await this.whatsappService.sendTextMessage(
            userId,
            processedContent,
            tenantAccessToken,
            phoneNumberId,
          );
          messagePayload = { type: 'text', text: processedContent };
        }

        // --- 3. Pós-Envio ---
        await this.saveMessage(conversationId, 'MODEL', messagePayload);
        await this.prisma.contact.update({
          where: { id: conversationId },
          data: { currentStep: step.step || 0 },
        });

        await new Promise((resolve) =>
          setTimeout(resolve, step.delayAfter || 1200),
        );
      } catch (error) {
        console.error(
          `[${conversationId}] Erro ao executar passo ${step.step}:`,
          error,
        );
      }
    }
    console.log(`[${conversationId}] Funil concluído.`);
  }

  // =================================================================
  // MÉTODOS AUXILIARES (Copiados do seu bot.controller)
  // =================================================================

  private findProductByKeywords(
    message: string,
    products: Product[],
  ): Product | null {
    if (!message) return null;
    const messageLower = message.toLowerCase();
    for (const product of products) {
      if (
        product.keywords &&
        Array.isArray(product.keywords) &&
        product.keywords.some((keyword: string) =>
          keyword && messageLower.includes(keyword.toLowerCase()),
        )
      ) {
        return product;
      }
    }
    return null;
  }

  private buildProductDataString(product: Product | undefined): string {
    if (!product) return 'Nenhum produto específico selecionado no momento.';
    return `
       - Nome do Produto: ${product.name || 'Não informado'}
       - Descrição: ${product.description || 'Não informada'}
       - Benefícios Principais: ${product.benefits?.join(', ') || 'Não informados'}
     `;
  }

  // =================================================================
  // MÉTODO AUXILIAR: saveMessage
  // (Substitui o seu 'saveMessage' do firebase.service)
  // =================================================================
  private async saveMessage(
    contactId: string,
    role: 'USER' | 'MODEL',
    messagePayload: MessagePart,
  ): Promise<Message> {
    try {
      const newMessage = await this.prisma.message.create({
        data: {
          contactId: contactId,
          role: role,
          body: messagePayload.text,
          status: messagePayload.status || 'sent',
          type: messagePayload.type || 'text',
          mediaUrl: messagePayload.mediaUrl,
          mimeType: messagePayload.mimeType,
          
        },
      });

      // Após salvar, avise o front-end imediatamente
      this.eventsGateway.emitNewMessage(contactId, newMessage);

      // Atualiza o 'lastUserMessage' no Contato para preview
      if (role === 'USER') {
        const lastUserMessage =
          messagePayload.type === 'text'
            ? messagePayload.text
            : `[${messagePayload.type}]`;

        await this.prisma.contact.update({
          where: { id: contactId },
          data: {
            lastUserMessage: lastUserMessage.substring(0, 100), // Limita a 100 chars
            lastMessageAt: new Date(),
          },
        });
      }
      return newMessage;
    } catch (error) {
      console.error(`Falha ao salvar mensagem para ${contactId}:`, error);
      throw error; // Lança o erro para que o 'processMessage' possa saber
    }
  }
}