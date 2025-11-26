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
// TIPOS E INTERFACES
// =======================================================
type TenantConfig = Tenant;
type ConversationState = Contact & { messages?: Message[] };

// Interface para o Buffer em memória
interface BufferedMessage {
  timer: NodeJS.Timeout;
  accumulatedText: string; // Texto de todas as mensagens juntas
  latestUserMessage: MessagePart; // A última mensagem (para ter metadados)
  latestSavedMessage: Message; // A última salva no banco
  triggerFunnelNow: boolean; // Se alguma msg do lote ativou gatilho
}

@Injectable()
export class WebhookService {
  // Mapa para guardar os buffers de cada conversa (tenantId_waId -> Buffer)
  private messageBuffers = new Map<string, BufferedMessage>();

  // Tempo de espera para juntar mensagens (em milissegundos)
  private readonly BUFFER_DELAY_MS = 10000; // 10 segundos

  constructor(
    private prisma: PrismaService,
    private geminiService: GeminiService,
    private storageService: StorageService,
    private whatsappService: WhatsappService,
    private eventsGateway: EventsGateway,
  ) { }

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
      if (!phoneNumberFromMeta) {
        console.warn('Webhook recebido sem phone_number_id na metadata.');
        return;
      }
      const phoneNumberId = String(phoneNumberFromMeta);

      const from = message.from;
      const wamid = message.id;

      // --- 1. IDEMPOTÊNCIA ---
      if (!wamid) return;
      const alreadyProcessed = await this.prisma.processedMessage.findUnique({ where: { wamid } });
      if (alreadyProcessed) {
        console.log(`[IDEMPOTÊNCIA] Mensagem duplicada ${wamid}. Ignorando.`);
        return;
      }
      await this.prisma.processedMessage.create({ data: { wamid } });

      // --- 2. BUSCA DO TENANT ---
      const tenantConfig = await this.prisma.tenant.findUnique({ where: { phoneNumberId: phoneNumberId } });

      if (!tenantConfig || !tenantConfig.metaAccessToken || !tenantConfig.phoneNumberId) {
        console.error(`[CRÍTICO] Tenant incompleto para Phone ID: ${phoneNumberId}.`);
        return;
      }

      const tenantId = tenantConfig.id;
      const bufferKey = `${tenantId}_${from}`;

      // Marca como lida
      await this.whatsappService.markMessageAsRead(
        wamid,
        tenantConfig.metaAccessToken,
        phoneNumberId
      );

      // --- 3. ENCONTRA OU CRIA O CONTATO ---
      const contactData = change.value.contacts?.[0];
      const contactName = contactData?.profile?.name || from;
      const profilePic = contactData?.profile_pic_url || null;

      const contact = await this.prisma.contact.upsert({
        where: { tenantId_waId: { tenantId, waId: from } },
        create: {
          waId: from,
          name: contactName,
          profilePic: profilePic,
          tenantId: tenantId,
          lastMessageAt: new Date(),
          status: 'WAITING_GEMINI',
          botStatus: 'ACTIVE',
        },
        update: {
          name: contactName,
          profilePic: profilePic,
          lastMessageAt: new Date(),
        },
        include: { messages: { orderBy: { timestamp: 'asc' }, take: 20 } },
      });

      // --- 4. VERIFICA O STATUS DO BOT ---
      if (contact.botStatus === 'PAUSED') {
        console.log(`Bot PAUSADO para ${contact.id}. Salvando...`);

        // Salva a mensagem normalmente mesmo com o bot pausado
        const processedMsg = await this.handleIncomingMessageContent(message, tenantConfig, contact.id);

        if (processedMsg) {
          await this.saveMessage(contact.id, 'USER', processedMsg);
        }
        return;
      }

      // --- 5. PROCESSA O PAYLOAD ---
      // Chamamos a função que sabe baixar midias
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

      // --- 6. LÓGICA DE BUFFER (DEBOUNCE) ---

      if (this.messageBuffers.has(bufferKey)) {
        const existingBuffer = this.messageBuffers.get(bufferKey);
        clearTimeout(existingBuffer!.timer);

        // Acumula o texto (se for texto)
        const newText = userMessage.type === 'text' ? userMessage.text : ` [${userMessage.type}] `;
        existingBuffer!.accumulatedText += ` ${newText}`;

        // Atualiza as referências
        existingBuffer!.latestUserMessage = userMessage; // Mantém o objeto mais recente (com rawData se for o caso)
        existingBuffer!.latestSavedMessage = savedUserMessage;
        if (triggerFunnelNow) existingBuffer!.triggerFunnelNow = true;

        // Define novo timer
        existingBuffer!.timer = setTimeout(() => {
          this.flushBuffer(bufferKey, tenantConfig, contact);
        }, this.BUFFER_DELAY_MS);

        console.log(`[Buffer] Mensagem acumulada para ${from}. Aguardando...`);

      } else {
        // Primeiro fragmento
        const newTimer = setTimeout(() => {
          this.flushBuffer(bufferKey, tenantConfig, contact);
        }, this.BUFFER_DELAY_MS);

        this.messageBuffers.set(bufferKey, {
          timer: newTimer,
          accumulatedText: userMessage.type === 'text' ? userMessage.text : `[${userMessage.type}]`,
          latestUserMessage: userMessage, // IMPORTANTE: Este objeto tem o rawData!
          latestSavedMessage: savedUserMessage,
          triggerFunnelNow: triggerFunnelNow
        });

        console.log(`[Buffer] Novo buffer iniciado para ${from}.`);
      }

    } catch (error) {
      console.error('Erro CRÍTICO no processWebhookEvent:', error);
    }
  }

  // --- FUNÇÃO QUE DISPARA QUANDO O TIMER ACABA ---
  private async flushBuffer(
    bufferKey: string,
    tenantConfig: TenantConfig,
    contact: any // Contact com messages
  ) {
    const bufferData = this.messageBuffers.get(bufferKey);
    if (!bufferData) return;

    // Remove do mapa para limpar
    this.messageBuffers.delete(bufferKey);

    console.log(`[Buffer] Disparando processamento para ${bufferKey}. Texto acumulado: "${bufferData.accumulatedText}"`);

    // Cria um "objeto de mensagem falso" contendo o texto acumulado
    // Mantém o rawData da última mensagem (se houver), para o caso de ser um áudio picado
    const aggregatedUserMessage = {
      ...bufferData.latestUserMessage,
      text: bufferData.accumulatedText.trim()
    };

    // Chama o processador principal com o texto acumulado e o objeto original (com rawData)
    await this.processMessage(
      tenantConfig,
      contact,
      aggregatedUserMessage,
      bufferData.latestSavedMessage,
      bufferData.triggerFunnelNow
    );
  }

  // =================================================================
  // MÉTODO PRIVADO: handleIncomingMessageContent
  // (Lida com o download de mídias e processamento das mensagens)
  // =================================================================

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
        // Se for imagem, também pode ser útil para IA Multimodal
        if (msgType === 'audio' || msgType === 'image') {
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

        // 4. Upload FTP
        publicUrl = await this.storageService.uploadFileToHostGator(mockFile);
        console.log(`[MEDIA] Salvo no FTP: ${publicUrl}`);

      } catch (err) {
        console.error(`[MEDIA] Erro ao baixar/salvar:`, err);
      }

      return {
        type: msgType,
        text: `[${msgType} recebido]`,
        mediaUrl: publicUrl,
        mimeType: mimeType,
        rawData: base64Data || undefined // Aqui vai o Base64 para o Gemini
      };
    }

    return null;
  }

  // =================================================================
  // MÉTODO PRIVADO: processMessage
  // (O "Cérebro" do Bot)
  // =================================================================
  private async processMessage(
    tenantConfig: TenantConfig,
    conversationState: ConversationState,
    userMessage: MessagePart,      // <-- O objeto ORIGINAL com rawData e texto acumulado
    savedUserMessage: Message,     // <-- O objeto SALVO com o ID
    triggerFunnelNow: boolean,
  ) {
    const userId = conversationState.waId;
    const conversationId = conversationState.id;
    const phoneNumberId = tenantConfig.phoneNumberId!;
    const tenantAccessToken = tenantConfig.metaAccessToken!;
    const geminiApiKey = tenantConfig.geminiApiKey;

    try {
      const tenantProducts = await this.prisma.product.findMany({
        where: { tenantId: tenantConfig.id },
      });

      let product = tenantProducts.find(p => p.id === conversationState.currentProductId);
      let actionTaken = false;

      // 1. Busca Produto por Keyword
      if (!product) {
        const matchedProduct = this.findProductByKeywords(userMessage.text, tenantProducts);
        if (matchedProduct) {
          console.log(`[${conversationId}] Produto encontrado via texto acumulado!`);
          product = matchedProduct;
          await this.prisma.contact.update({
            where: { id: conversationId },
            data: { currentProductId: matchedProduct.id, status: 'IN_FUNNEL' },
          });
          conversationState.currentProductId = matchedProduct.id;
          conversationState.status = 'IN_FUNNEL';
        }
      }

      // 2. Funil Principal
      if (product && conversationState.status === 'IN_FUNNEL' && !conversationState.mainFunnelExecuted) {
        const salesFunnel = product.salesFunnel as any[];
        if (salesFunnel && salesFunnel.length > 0) {
          const introText = `Olá! Vi que você tem interesse em ${product.name}.`;
          await this.whatsappService.sendTextMessage(userId, introText, tenantAccessToken, phoneNumberId);
          await this.saveMessage(conversationId, 'MODEL', { type: 'text', text: introText });

          await this.executeFunnel(userId, conversationId, salesFunnel, conversationState, tenantAccessToken, phoneNumberId);

          await this.prisma.contact.update({ where: { id: conversationId }, data: { status: 'WAITING_GEMINI', mainFunnelExecuted: true } });
          actionTaken = true;
        }
      }

      // 3. Gatilhos
      const triggeredFunnels = product?.triggeredFunnels as any[];
      if (!actionTaken && triggeredFunnels) {
        for (const trigger of triggeredFunnels) {
          if (trigger.trigger_keywords?.some((kw: string) => kw && userMessage.text.toLowerCase().includes(kw.toLowerCase()))) {
            actionTaken = true;
            console.log(`[${conversationId}] Gatilho acionado pelo texto acumulado!`);
            if (trigger.funnel) await this.executeFunnel(userId, conversationId, trigger.funnel, conversationState, tenantAccessToken, phoneNumberId);
            await this.prisma.contact.update({ where: { id: conversationId }, data: { status: 'WAITING_GEMINI' } });
            break;
          }
        }
      }

      // 4. Gemini
      if (!actionTaken) {
        if (!geminiApiKey) {
          console.error(`[${conversationId}] ERRO: Tenant sem geminiApiKey.`);
          return;
        }

        const historyForGemini: Content[] = (conversationState.messages || []).map((msg: Message) => ({
          role: msg.role === 'USER' ? 'user' : 'model',
          parts: [{ text: msg.body }],
        }));

        const productData = this.buildProductDataString(product);
        const finalSystemPrompt = tenantConfig.geminiPromptTemplate
          ?.replace(/\${botName}/g, tenantConfig.botName || 'Assistente')
          .replace(/\${companyName}/g, tenantConfig.companyName || 'Empresa')
          .replace(/\${productData}/g, productData) || 'Seja útil.';

        // Monta a mensagem para o Gemini usando o 'userMessage' (que tem o rawData)
        // e o 'userMessage.text' (que tem o texto acumulado "Oi tudo bem")
        const geminiMessage: MessagePart = {
          type: (userMessage.type as MessagePart['type']) || 'text',
          text: userMessage.text, // Texto acumulado
          mediaUrl: userMessage.mediaUrl || undefined,
          mimeType: userMessage.mimeType || undefined,
          rawData: userMessage.rawData || undefined, // Base64 (se houver)
        };

        const botResponseText = await this.geminiService.getGeminiResponse(
          finalSystemPrompt,
          historyForGemini,
          geminiMessage,
          geminiApiKey,
        );

        if (botResponseText) {
          await this.whatsappService.sendTextMessage(userId, botResponseText, tenantAccessToken, phoneNumberId);
          await this.saveMessage(conversationId, 'MODEL', { type: 'text', text: botResponseText });

          // Marca TODAS as mensagens pendentes desse usuário como respondidas
          await this.prisma.message.updateMany({
            where: { contactId: conversationId, role: 'USER', status: { not: 'respondido' } },
            data: { status: 'respondido' }
          });
        }
      }

    } catch (error) {
      console.error(`Erro no processMessage:`, error);
    }
  }

  // =================================================================
  // MÉTODOS AUXILIARES
  // =================================================================

  private async executeFunnel(userId: string, conversationId: string, steps: any[], conversationState: any, tenantAccessToken: string, phoneNumberId: string) {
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
        // --- 1. NORMALIZAÇÃO DA URL ---
        // O Front manda em 'content', mas sistemas antigos podem mandar em 'audio_url'
        const mediaUrl = step.content || step.audio_url || step.video_url || step.image_url;

        let action = 'digitando';
        let baseDelay = 2500;

        // Ajuste das ações baseadas no tipo
        if (step.type === "audio") { action = "gravando áudio"; baseDelay = 5000; }
        else if (step.type === "text") {
          const content = step.text_fallback || step.content || "";
          const lengthFactor = Math.min(content.length / 30, 6);
          baseDelay = 1500 + lengthFactor * 500;
        }
        else if (["image", "video", "document"].includes(step.type)) { action = "enviando mídia"; baseDelay = 3500; }

        console.log(`[SIMULAÇÃO] ${action} para ${userId}...`);

        // Delay inicial (antes de enviar)
        await new Promise((resolve) =>
          setTimeout(resolve, Math.max(step.delayBefore || baseDelay, 1500)),
        );

        // --- 2. LÓGICA DE ENVIO CORRIGIDA ---

        if (step.type === 'audio' && mediaUrl) {
          // CORREÇÃO: Usa a variável normalizada 'mediaUrl'
          await this.whatsappService.sendAudioMessage(userId, mediaUrl, tenantAccessToken, phoneNumberId);
          messagePayload = { type: 'audio', text: replacePlaceholders(step.text_fallback || `[Áudio]`), mediaUrl: mediaUrl };

        } else if (step.type === 'image' && mediaUrl) {
          const caption = replacePlaceholders(step.caption || '');
          await this.whatsappService.sendImageMessage(userId, mediaUrl, caption, tenantAccessToken, phoneNumberId);
          messagePayload = { type: 'image', text: caption || `[Imagem]`, mediaUrl: mediaUrl };

        } else if (step.type === 'document' && mediaUrl) {
          const fileName = replacePlaceholders(step.fileName || 'Documento.pdf');
          await this.whatsappService.sendDocumentMessage(userId, mediaUrl, fileName, tenantAccessToken, phoneNumberId);
          messagePayload = { type: 'document', text: `[Documento: ${fileName}]`, mediaUrl: mediaUrl };

        } else if (step.type === 'video' && mediaUrl) {
          const caption = replacePlaceholders(step.caption || '');
          await this.whatsappService.sendVideoMessage(userId, mediaUrl, caption, tenantAccessToken, phoneNumberId);
          messagePayload = { type: 'video', text: caption || `[Vídeo]`, mediaUrl: mediaUrl };

        } else {
          // Fallback para TEXTO
          const content = step.text_fallback || step.content; // Aqui 'content' é texto mesmo
          if (!content) continue;

          const processedContent = replacePlaceholders(content);
          await this.whatsappService.sendTextMessage(userId, processedContent, tenantAccessToken, phoneNumberId);
          messagePayload = { type: 'text', text: processedContent };
        }

        // Salva e atualiza o passo atual
        await this.saveMessage(conversationId, 'MODEL', messagePayload!);
        await this.prisma.contact.update({
          where: { id: conversationId },
          data: { currentStep: step.step || 0 },
        });

        // Delay final (após enviar)
        await new Promise((resolve) =>
          setTimeout(resolve, step.delayAfter || 1200),
        );

      } catch (error) {
        console.error(`[${conversationId}] Erro ao executar passo ${step.step}:`, error);
      }
    }
    console.log(`[${conversationId}] Funil concluído.`);
  }

  private findProductByKeywords(text: string, products: any[]) {
    if (!text) return null;
    const lower = text.toLowerCase();
    return products.find(p => p.keywords.some((k: string) => lower.includes(k.toLowerCase()))) || null;
  }

  private buildProductDataString(product: any) {
    return product ? `Produto: ${product.name}` : '';
  }

  private async saveMessage(contactId: string, role: 'USER' | 'MODEL', payload: MessagePart): Promise<Message> {
    try {
      const newMessage = await this.prisma.message.create({
        data: {
          contactId,
          role,
          body: payload.text,
          type: payload.type || 'text',
          mediaUrl: payload.mediaUrl,
          mimeType: payload.mimeType,
          status: payload.status || 'sent'
        }
      });

      // Notifica o front-end em tempo real
      this.eventsGateway.emitNewMessage(contactId, newMessage);

      if (role === 'USER') {
        const lastUserMessage = payload.type === 'text' ? payload.text : `[${payload.type}]`;
        await this.prisma.contact.update({
          where: { id: contactId },
          data: {
            lastUserMessage: lastUserMessage.substring(0, 100),
            lastMessageAt: new Date(),
          },
        });
      }
      return newMessage;
    } catch (error) {
      console.error(`Falha ao salvar mensagem para ${contactId}:`, error);
      throw error;
    }
  }
}