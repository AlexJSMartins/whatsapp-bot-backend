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
import { NotificationService } from 'src/notification/notification.service';
import { Express } from 'express'; // Para o mock do Multer
import axios from 'axios';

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
  latestWamid: string;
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
    private notificationService: NotificationService,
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
      const phoneNumberId = change.value.metadata.phone_number_id;
      if (!phoneNumberId) return;

      const from = message.from;
      const wamid = message.id;

      // 1. IDEMPOTÊNCIA
      if (!wamid) return;
      const alreadyProcessed = await this.prisma.processedMessage.findUnique({ where: { wamid } });
      if (alreadyProcessed) return;
      await this.prisma.processedMessage.create({ data: { wamid } });

      // 2. BUSCA TENANT
      const tenantConfig = await this.prisma.tenant.findUnique({ where: { phoneNumberId } });
      if (!tenantConfig) return;

      const bufferKey = `${tenantConfig.id}_${from}`;



      // 3. CONTATO
      const contactData = change.value.contacts?.[0];
      const contact = await this.prisma.contact.upsert({
        where: { tenantId_waId: { tenantId: tenantConfig.id, waId: from } },
        create: {
          waId: from,
          name: contactData?.profile?.name || from,
          tenantId: tenantConfig.id,
          status: 'WAITING_GEMINI'
        },
        update: {
          name: contactData?.profile?.name || from,
          lastMessageAt: new Date()
        },
      });

      // 4. PROCESSA O CONTEÚDO E SALVA IMEDIATAMENTE (PARA APARECER NO PAINEL)
      const userMessage = await this.handleIncomingMessageContent(message, tenantConfig, contact.id);

      if (userMessage) {
        // SALVA NO BANCO AGORA!
        const savedMsg = await this.saveMessage(contact.id, 'USER', userMessage, wamid);

        try {
          await this.notificationService.sendPushToTenant(
            tenantConfig.id,     // ID do Tenant
            // Se contact.name for null, usa o número (waId) ou "Cliente"
            contact.name || contact.waId || 'Cliente',
            // Garante que o texto nunca seja null
            userMessage.text || 'Nova mensagem recebida',
            // Dados adicionais para o app usar para abrir o chat correto
            { 
              contactId: contact.id, 
              contactName: contact.name || ''
            }
          );
        } catch (error) {
          console.error('Erro ao enviar push notification:', error);
        }

        // Se o bot estiver pausado, paramos aqui (mensagem salva, painel atualizado)
        if (contact.botStatus === 'PAUSED') return;

        // 5. LÓGICA DE BUFFER (ACUMULAR TEXTO PARA INTELIGÊNCIA)
        let triggerNow = false;
        if (message.type === 'interactive') triggerNow = true;

        if (this.messageBuffers.has(bufferKey)) {
          const buffer = this.messageBuffers.get(bufferKey)!;
          clearTimeout(buffer.timer);

          // Acumula texto
          const newText = userMessage.type === 'text' ? userMessage.text : ` [${userMessage.type}] `;
          buffer.accumulatedText += ` ${newText}`;
          buffer.latestUserMessage = userMessage; // Atualiza contexto
          buffer.latestWamid = wamid; // Atualiza o ID para marcar como lido depois
          if (triggerNow) buffer.triggerFunnelNow = true;

          buffer.timer = setTimeout(() => this.flushBuffer(bufferKey, tenantConfig, contact), this.BUFFER_DELAY_MS);

        } else {
          // Novo Buffer
          const timer = setTimeout(() => this.flushBuffer(bufferKey, tenantConfig, contact), this.BUFFER_DELAY_MS);
          this.messageBuffers.set(bufferKey, {
            timer,
            accumulatedText: userMessage.type === 'text' ? userMessage.text : `[${userMessage.type}]`,
            latestUserMessage: userMessage,
            latestSavedMessage: savedMsg,
            triggerFunnelNow: triggerNow,
            latestWamid: wamid // Guarda o ID desta mensagem
          });
        }
      }

    } catch (error) {
      console.error('Erro no webhook:', error);
    }
  }

  // --- FUNÇÃO QUE DISPARA QUANDO O TIMER ACABA ---
  private async flushBuffer(bufferKey: string, tenantConfig: TenantConfig, contact: any) {
    const bufferData = this.messageBuffers.get(bufferKey);
    if (!bufferData) return;
    this.messageBuffers.delete(bufferKey);

    const aggregatedMessage = { ...bufferData.latestUserMessage, text: bufferData.accumulatedText.trim() };

    // Passamos o latestWamid para o processMessage
    await this.processMessage(
      tenantConfig,
      contact,
      aggregatedMessage,
      bufferData.latestSavedMessage,
      bufferData.triggerFunnelNow,
      bufferData.latestWamid // <--- NOVO ARGUMENTO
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
    wamidToMarkRead: string
  ) {
    const userId = conversationState.waId;
    const conversationId = conversationState.id;
    const phoneNumberId = tenantConfig.phoneNumberId!;
    const tenantAccessToken = tenantConfig.metaAccessToken!;
    const geminiApiKey = tenantConfig.geminiApiKey;

    // Helper para marcar lido
    const markReadSuccess = async () => {
      await this.whatsappService.markMessageAsRead(wamidToMarkRead, tenantAccessToken, phoneNumberId);
    };

    try {
      const tenantProducts = await this.prisma.product.findMany({ where: { tenantId: tenantConfig.id } });
      let product = tenantProducts.find(p => p.id === conversationState.currentProductId);
      let actionTaken = false;

      // PASSO 1 & 1.5: Identificação de Produto
      if (!product) {
        product = this.findProductByKeywords(userMessage.text, tenantProducts);
        if (!product) product = this.findProductByKeywords(userMessage.text, tenantProducts);

        if (product) {
          conversationState.currentProductId = product.id;
          conversationState.status = 'IN_FUNNEL';
          await this.prisma.contact.update({ where: { id: conversationId }, data: { currentProductId: product.id, status: 'IN_FUNNEL' } });
        }
      }

      // PASSO 2: GATILHOS
      const triggeredFunnels = product?.triggeredFunnels as any[];
      if (!actionTaken && triggeredFunnels) {
        for (const trigger of triggeredFunnels) {
          const isMatch = trigger.trigger_keywords?.some((kw: string) => kw && userMessage.text.toLowerCase().includes(kw.toLowerCase()));
          if (isMatch) {
            console.log(`[${conversationId}] Gatilho acionado: ${trigger.name}`);

            // SUCESSO: Marca como lida ANTES de enviar a resposta
            await markReadSuccess();

            if (trigger.funnel) await this.executeFunnel(userId, conversationId, trigger.funnel, conversationState, tenantAccessToken, phoneNumberId);
            actionTaken = true;
            break;
          }
        }
      }

      // PASSO 3: FUNIL PRINCIPAL
      if (!actionTaken && product && conversationState.status === 'IN_FUNNEL' && !conversationState.mainFunnelExecuted) {
        const salesFunnel = product.salesFunnel as any[];
        if (salesFunnel && salesFunnel.length > 0) {
          // SUCESSO: Marca como lida
          await markReadSuccess();

          const introText = `Olá! Que bom que você se interessou pelo ${product.name}. 
Pode ficar tranquilo que nosso atendimento aqui é 100% humano e seguro.`;
          await this.whatsappService.sendTextMessage(userId, introText, tenantAccessToken, phoneNumberId);
          await this.saveMessage(conversationId, 'MODEL', { type: 'text', text: introText });
          await this.executeFunnel(userId, conversationId, salesFunnel, conversationState, tenantAccessToken, phoneNumberId);

          await this.prisma.contact.update({ where: { id: conversationId }, data: { status: 'WAITING_GEMINI', mainFunnelExecuted: true } });
          actionTaken = true;
        }
      }

      // PASSO 4: GEMINI (FALLBACK)
      if (!actionTaken) {
        if (!geminiApiKey) {
          console.log("Sem chave Gemini. Mensagem permanecerá NÃO LIDA.");
          return;
        }

        let botResponseText: string | null = null;

        try {
          // Prepara o contexto e a mensagem (USANDO SEU CÓDIGO)
          const historyForGemini: Content[] = (conversationState.messages || []).map((msg: Message) => ({
            role: msg.role === 'USER' ? 'user' : 'model',
            parts: [{ text: msg.body }],
          }));

          const productData = this.buildProductDataString(product);
          const finalSystemPrompt = tenantConfig.geminiPromptTemplate
            ?.replace(/\${botName}/g, tenantConfig.botName || 'Assistente')
            .replace(/\${companyName}/g, tenantConfig.companyName || 'Empresa')
            .replace(/\${productData}/g, productData) || 'Seja útil.';

          const geminiMessage: MessagePart = {
            type: (userMessage.type as MessagePart['type']) || 'text',
            text: userMessage.text,
            mediaUrl: userMessage.mediaUrl || undefined,
            mimeType: userMessage.mimeType || undefined,
            rawData: userMessage.rawData || undefined,
          };

          // 4.2: Tenta a chamada
          botResponseText = await this.geminiService.getGeminiResponse(
            finalSystemPrompt,
            historyForGemini,
            geminiMessage,
            geminiApiKey,
          );
          const history = (conversationState.messages || []).map(m => ({ role: m.role === 'USER' ? 'user' : 'model', parts: [{ text: m.body }] }));
          const prompt = tenantConfig.geminiPromptTemplate?.replace('${botName}', tenantConfig.botName || 'Bot') || 'Ajude o cliente.';

          botResponseText = await this.geminiService.getGeminiResponse(prompt, history, userMessage, geminiApiKey);

        } catch (error) {
          // 4.3: SE FALHAR (503, etc.), captura o erro e ZERA a resposta
          console.error(`[${conversationId}] ❌ ERRO FATAL NO GEMINI. Resposta bloqueada para o cliente.`, error);
          botResponseText = null;
        }

        // --- BLOCO DE RESPOSTA FINAL (SÓ EXECUTA SE botResponseText TIVER CONTEÚDO) ---
        if (botResponseText) {
          await markReadSuccess();
          await this.whatsappService.sendTextMessage(userId, botResponseText, tenantAccessToken, phoneNumberId);
          await this.saveMessage(conversationId, 'MODEL', { type: 'text', text: botResponseText });

          // Marca TODAS as mensagens pendentes desse usuário como respondidas
          await this.prisma.message.updateMany({
            where: { contactId: conversationId, role: 'USER', status: { not: 'respondido' } },
            data: { status: 'respondido' }
          });
        }
        // Se botResponseText for null (erro), ele simplesmente não faz nada.
      }

    } catch (error) {
      // Este catch é o catch geral do processMessage (menos provável de ser atingido agora)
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
        const mediaUrl = step.content || step.audio_url || step.video_url || step.image_url;

        let action = 'digitando';
        let baseDelay = 2500;

        if (step.type === "audio") { action = "gravando áudio"; baseDelay = 5000; }
        else if (step.type === "text") {
          const content = step.text_fallback || step.content || "";
          const lengthFactor = Math.min(content.length / 30, 6);
          baseDelay = 1500 + lengthFactor * 500;
        }
        else if (["image", "video", "document"].includes(step.type)) { action = "enviando mídia"; baseDelay = 3500; }

        console.log(`[SIMULAÇÃO] ${action} para ${userId}...`);

        await new Promise((resolve) =>
          setTimeout(resolve, Math.max(step.delayBefore || baseDelay, 1500)),
        );

        // --- FUNÇÃO AUXILIAR PARA DOWNLOAD E UPLOAD ---
        const processMediaUpload = async (url: string, filename: string) => {
          console.log(`[FUNIL] Baixando mídia para upload: ${url}`);
          const response = await axios.get(url, { responseType: 'arraybuffer' });
          const buffer = Buffer.from(response.data as any);

          const mockFile: any = {
            buffer: buffer,
            originalname: filename,
            mimetype: response.headers['content-type'],
            size: buffer.length
          };
          // Faz o upload (Se for áudio converte, se for imagem só sobe)
          return await this.whatsappService.uploadMediaToMeta(mockFile, phoneNumberId, tenantAccessToken);
        };

        // --- 2. LÓGICA DE ENVIO ---

        if (step.type === 'audio' && mediaUrl) {
          try {
            const mediaId = await processMediaUpload(mediaUrl, 'audio_funnel.mp3');
            await this.whatsappService.sendAudioMessageById(userId, mediaId, tenantAccessToken, phoneNumberId);
            messagePayload = { type: 'audio', text: replacePlaceholders(step.text_fallback || `[Áudio]`), mediaUrl: mediaUrl };
          } catch (err) {
            console.error('[FUNIL] Falha upload audio, tentando URL...', err);
            await this.whatsappService.sendAudioMessage(userId, mediaUrl, tenantAccessToken, phoneNumberId);
            messagePayload = { type: 'audio', text: replacePlaceholders(step.text_fallback || `[Áudio]`), mediaUrl: mediaUrl };
          }

        } else if (step.type === 'image' && mediaUrl) {
          const caption = replacePlaceholders(step.caption || '');
          try {
            // Tenta enviar por ID (Mais estável)
            const mediaId = await processMediaUpload(mediaUrl, 'image_funnel.jpg');
            await this.whatsappService.sendImageMessageById(userId, mediaId, caption, tenantAccessToken, phoneNumberId);
            messagePayload = { type: 'image', text: caption || `[Imagem]`, mediaUrl: mediaUrl };
          } catch (err) {
            console.error('[FUNIL] Falha upload imagem, tentando URL...', err);
            await this.whatsappService.sendImageMessage(userId, mediaUrl, caption, tenantAccessToken, phoneNumberId);
            messagePayload = { type: 'image', text: caption || `[Imagem]`, mediaUrl: mediaUrl };
          }

        } else if (step.type === 'document' && mediaUrl) {
          const fileName = replacePlaceholders(step.fileName || 'Documento.pdf');
          try {
            const mediaId = await processMediaUpload(mediaUrl, fileName);
            await this.whatsappService.sendDocumentMessageById(userId, mediaId, fileName, tenantAccessToken, phoneNumberId);
            messagePayload = { type: 'document', text: `[Documento: ${fileName}]`, mediaUrl: mediaUrl };
          } catch (err) {
            console.error('[FUNIL] Falha upload documento, tentando URL...', err);
            await this.whatsappService.sendDocumentMessage(userId, mediaUrl, fileName, tenantAccessToken, phoneNumberId);
            messagePayload = { type: 'document', text: `[Documento: ${fileName}]`, mediaUrl: mediaUrl };
          }

        } else if (step.type === 'video' && mediaUrl) {
          const caption = replacePlaceholders(step.caption || '');
          try {
            const mediaId = await processMediaUpload(mediaUrl, 'video_funnel.mp4');
            await this.whatsappService.sendVideoMessageById(userId, mediaId, caption, tenantAccessToken, phoneNumberId);
            messagePayload = { type: 'video', text: caption || `[Vídeo]`, mediaUrl: mediaUrl };
          } catch (err) {
            console.error('[FUNIL] Falha upload vídeo, tentando URL...', err);
            await this.whatsappService.sendVideoMessage(userId, mediaUrl, caption, tenantAccessToken, phoneNumberId);
            messagePayload = { type: 'video', text: caption || `[Vídeo]`, mediaUrl: mediaUrl };
          }

        } else {
          // TEXTO
          const content = step.text_fallback || step.content;
          if (!content) continue;

          const processedContent = replacePlaceholders(content);
          await this.whatsappService.sendTextMessage(userId, processedContent, tenantAccessToken, phoneNumberId);
          messagePayload = { type: 'text', text: processedContent };
        }

        // Salva e atualiza
        await this.saveMessage(conversationId, 'MODEL', messagePayload!);
        await this.prisma.contact.update({
          where: { id: conversationId },
          data: { currentStep: step.step || 0 },
        });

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

  private async saveMessage(
    contactId: string,
    role: 'USER' | 'MODEL',
    payload: MessagePart,
    wamid?: string
  ): Promise<Message> {
    try {
      const newMessage = await this.prisma.message.create({
        data: {
          contactId,
          role,
          body: payload.text,
          type: payload.type || 'text',
          mediaUrl: payload.mediaUrl,
          mimeType: payload.mimeType,
          status: payload.status || 'sent',
          wamid: wamid || null,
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