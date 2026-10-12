// backend/src/webhook/webhook.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { GeminiService } from 'src/utils/gemini/gemini.service';
import { StorageService } from 'src/utils/storage/storage.service';
import { WhatsappService } from 'src/utils/whatsapp/whatsapp.service';
import { MessagePart } from 'src/utils/bot.types';
import { Contact, Message, Tenant, TemplateStatus } from '@prisma/client';
import { Content } from '@google/generative-ai';
import { EventsGateway } from 'src/events/events.gateway';
import { NotificationService } from 'src/notification/notification.service';
import { Express } from 'express';
import axios from 'axios';
import { Queue } from 'bullmq';
import { InjectQueue } from '@nestjs/bullmq';
//import { TypebotService } from '../typebot/typebot.service';


// =======================================================
// TIPOS E INTERFACES
// =======================================================
type TenantConfig = Tenant & {
  phoneNumberId?: string;
  metaAccessToken?: string;
  metaVerifyToken?: string;
  webhookUrl?: string | null; // URL do webhook n8n
  n8nWebhookToken?: string | null; // Token de autenticação do n8n
};

type ConversationState = Contact & { messages?: Message[] };

interface BufferedMessage {
  timer: NodeJS.Timeout;
  accumulatedText: string;
  latestUserMessage: MessagePart;
  latestSavedMessage: Message;
  triggerFunnelNow: boolean;
  latestWamid: string;
}

@Injectable()
export class WebhookService {
  private readonly logger = new Logger(WebhookService.name);
  private messageBuffers = new Map<string, BufferedMessage>();
  private readonly BUFFER_DELAY_MS = 8000; // 8 segundos para acumular mensagens curtas
  server: any;

  constructor(
    @InjectQueue('ai-queue') private aiQueue: Queue,
    private prisma: PrismaService,
    private geminiService: GeminiService,
    private storageService: StorageService,
    private whatsappService: WhatsappService,
    private eventsGateway: EventsGateway,
    private notificationService: NotificationService,
    //private typebotService: TypebotService,
  ) { }

  // =================================================================
  // MÉTODO PÚBLICO: processWebhookEvent
  // =================================================================
  async processWebhookEvent(body: any) {
    // 1. VALIDAÇÃO BÁSICA DO PAYLOAD
    if (body.object !== 'whatsapp_business_account' || !body.entry) return;

    try {
      const change = body.entry[0].changes[0];
      const value = change.value;

      // --- ATUALIZAÇÃO DE STATUS DE TEMPLATE ---
      if (
        value.event === 'message_template_status_update' ||
        value.statuses?.some((s: any) => s.type === 'message_template')
      ) {
        await this.handleTemplateUpdate(value);
        return;
      }

      // =================================================================
      // CAPTURA DE STATUS DE LEITURA (Enviado, Entregue, Lido)
      // =================================================================
      if (value.statuses && value.statuses.length > 0) {
        const statusObj = value.statuses[0]; // sent, delivered, read, failed
        const statusWamid = statusObj.id;
        const statusCode = statusObj.status;

        this.logger.log(`[Status Webhook] Recebeu status '${statusCode}' para o WAMID: ${statusWamid}`);

        if (statusWamid && statusCode) {
          // 1. Busca a mensagem no banco antes de atualizar para garantir que existe
          const msgInDb = await this.prisma.message.findFirst({
            where: { wamid: statusWamid },
            include: { contact: true }
          });

          if (msgInDb) {
            this.logger.log(`[Status Webhook] Mensagem encontrada no banco! Atualizando status...`);
            
            // 2. Atualiza no banco
            const updatedMessage = await this.prisma.message.update({
              where: { id: msgInDb.id },
              data: { status: statusCode }
            });

            // 3. Emite o evento via Socket para a tela piscar na hora
            this.eventsGateway.emitNewMessage(
              msgInDb.contact.tenantId,
              msgInDb.contactId,
              updatedMessage // Passa a mensagem com o status novo!
            );
            
            this.logger.log(`[Status Webhook] Socket emitido com sucesso para Tenant: ${msgInDb.contact.tenantId}`);
          } else {
             this.logger.warn(`[Status Webhook] ALERTA: Mensagem com WAMID ${statusWamid} não encontrada no banco!`);
          }
        }
        
        // Se o payload não tiver um array de 'messages', encerra a execução aqui
        if (!value.messages) return; 
      }

      
      // =================================================================
      // --- MENSAGENS ---
      // =================================================================
      const messageData = value.messages?.[0];

      // 2. EXTRAÇÃO DO ID DO TELEFONE
      const phoneNumberId = value.metadata?.phone_number_id;

      if (!messageData || !phoneNumberId) return;

      const from = messageData.from;
      const wamid = messageData.id;

      // 3. IDEMPOTÊNCIA (Evita duplicidade)
      if (!wamid) return;
      const alreadyProcessed = await this.prisma.processedMessage.findUnique({ where: { wamid } });
      if (alreadyProcessed) return;
      await this.prisma.processedMessage.create({ data: { wamid } });

      // 4. BUSCA A SESSÃO E O TENANT
      const session = await this.prisma.whatsappSession.findUnique({
        where: { phoneNumberId },
        include: { tenant: true }
      });

      // Se não achou sessão ou a sessão não tem Tenant (Bot) configurado, ignora
      if (!session || !session.tenant) {
        this.logger.warn(`[Webhook] Mensagem recebida para PhoneID ${phoneNumberId}, mas sem Tenant configurado.`);
        return;
      }

      // 5. VERIFICAÇÃO DE PAGAMENTO
      const tenant = session.tenant;
      const now = new Date();

      if (tenant.status !== 'ACTIVE' && tenant.status !== 'TRIAL') {
        this.logger.warn(`[Bloqueio] Tenant ${tenant.name} tentou usar mas status é ${tenant.status}`);
        return; // Não responde nada
      }

      if (tenant.expiresAt && tenant.expiresAt < now) {
        this.logger.warn(`[Bloqueio] Tenant ${tenant.name} expirou em ${tenant.expiresAt}`);

        // Opcional: Atualiza para OVERDUE se já passou da data
        await this.prisma.tenant.update({
          where: { id: tenant.id },
          data: { status: 'OVERDUE' }
        });

        return; // Não responde nada
      }

      // --- FIM DA VERIFICAÇÃO DE PAGAMENTO ---

      const tenantData = session.tenant;

      // Puxa o token permanente do arquivo .env
      const systemToken = process.env.WHATSAPP_SYSTEM_TOKEN as string;

      // Injeta os tokens da sessão no objeto do tenant para compatibilidade
      const tenantConfig: TenantConfig = {
        ...tenantData,
        phoneNumberId: session.phoneNumberId,
        metaAccessToken: systemToken, // Usa o token do sistema para chamadas de mídia
        metaVerifyToken: session.verifyToken ?? undefined,
        n8nWebhookToken: tenantData.n8nWebhookToken // Injeta o token do n8n se existir
      };

      const bufferKey = `${tenantConfig.id}_${from}`;

     // 6. BUSCA O CONTATO ANTES PARA SABER A HORA DA ÚLTIMA MENSAGEM
      const existingContact = await this.prisma.contact.findUnique({
        where: { tenantId_waId: { tenantId: tenantConfig.id, waId: from } }
      });

      // Preserva o status atual ou inicia limpo
      let statusSessao = existingContact?.status || 'WAITING_GEMINI';
      let currentProductId = existingContact?.currentProductId;
      let mainFunnelExecuted = existingContact?.mainFunnelExecuted || false;

      //  Pega o status atual do bot
      let botStatusAtual = existingContact?.botStatus || 'ACTIVE';

      // =================================================================
      // 🔄 RESET DE SESSÃO (ESQUECIMENTO APÓS 4 HORAS)
      // =================================================================
      const HORAS_RESET = 24; // 24 horas para resetar a sessão do contato
      
      if (existingContact?.lastCustomerMessageAt) {
        const ultimaMensagemTempo = new Date(existingContact.lastCustomerMessageAt).getTime();
        
        // Voltando a dividir por (1000 * 60 * 60) para calcular em HORAS
        const diffHoras = (Date.now() - ultimaMensagemTempo) / (1000 * 60 * 60);

        // Se passou de 6 horas, limpa os dados
        if (diffHoras >= HORAS_RESET) { 
          this.logger.log(`[Reset] Sessão do contato ${from} expirou após ${diffHoras.toFixed(1)} horas. Resetando atendimento...`);
          
          statusSessao = 'WAITING_GEMINI';
          currentProductId = null;
          mainFunnelExecuted = false;

          //  Acorda o bot novamente para o novo dia de atendimento!
          botStatusAtual = 'ACTIVE';
        }
      }

      // 7. CRIA OU ATUALIZA O CONTATO JÁ APLICANDO O RESET (SE HOUVER) E RENOVANDO A JANELA DE 24H
      const contactData = value.contacts?.[0];
      const contact = await this.prisma.contact.upsert({
        where: { tenantId_waId: { tenantId: tenantConfig.id, waId: from } },
        create: {
          waId: from,
          name: contactData?.profile?.name || from,
          tenantId: tenantConfig.id,
          status: statusSessao,
          botStatus: botStatusAtual as any, // Salva o status do bot no banco
          lastCustomerMessageAt: new Date(),
          lastMessageAt: new Date(),
          is24hWindowOpen: true,
        },
        update: {
          name: contactData?.profile?.name || undefined,
          status: statusSessao,
          currentProductId: currentProductId, 
          mainFunnelExecuted: mainFunnelExecuted,
          botStatus: botStatusAtual as any, // Atualiza o status do bot
          lastCustomerMessageAt: new Date(), // Renova a janela
          lastMessageAt: new Date(),
          is24hWindowOpen: true,
        },
      });

      this.eventsGateway.emitContactUpdate({
        id: contact.id,
        tenantId: tenantConfig.id,
        is24hWindowOpen: true,
        botStatus: contact.botStatus ?? undefined,
        ...(contact.lastCustomerMessageAt && { lastCustomerMessageAt: contact.lastCustomerMessageAt }),
      });


      // 8. PROCESSA O CONTEÚDO E SALVA IMEDIATAMENTE
      const userMessage = await this.handleIncomingMessageContent(messageData, tenantConfig, contact.id);

      if (userMessage) {
        // SALVA NO BANCO
        const savedMsg = await this.saveMessage(contact.id, 'USER', userMessage, wamid);


        this.eventsGateway.emitNewMessage(
          tenantConfig.id,
          contact.id,
          savedMsg
        );

        this.eventsGateway.emitContactUpdate({
          id: contact.id,
          tenantId: tenantConfig.id,
          lastMessageAt: new Date(),
        });

        // =====================================================================
        // DISPARA PARA O N8N ANTES DE QUALQUER OUTRA LÓGICA, 
        // PARA GARANTIR MÁXIMA REATIVIDADE NO N8N DO CLIENTE
        // =====================================================================
        this.fireN8nWebhook(tenantConfig, contact, userMessage);
        // =====================================================================


        try {
          await this.notificationService.sendPushToTenant(
            tenantConfig.id,
            contact.name || contact.waId || 'Cliente',
            userMessage.text || 'Nova mensagem recebida',
            {
              contactId: contact.id,
              contactName: contact.name || ''
            }
          );
        } catch (error) {
          this.logger.error('Erro ao enviar push notification:', error);
        }

        if (contact.botStatus === 'PAUSED') return;

        // 9. LÓGICA DE BUFFER
        let triggerNow = false;
        if (messageData.type === 'interactive') triggerNow = true;

        if (this.messageBuffers.has(bufferKey)) {
          const buffer = this.messageBuffers.get(bufferKey)!;
          clearTimeout(buffer.timer);

          const newText = userMessage.type === 'text' ? userMessage.text : ` [${userMessage.type}] `;
          buffer.accumulatedText += ` ${newText}`;
          buffer.latestUserMessage = userMessage;
          buffer.latestWamid = wamid;
          if (triggerNow) buffer.triggerFunnelNow = true;

          buffer.timer = setTimeout(() => this.flushBuffer(bufferKey, tenantConfig, contact), this.BUFFER_DELAY_MS);

        } else {
          const timer = setTimeout(() => this.flushBuffer(bufferKey, tenantConfig, contact), this.BUFFER_DELAY_MS);
          this.messageBuffers.set(bufferKey, {
            timer,
            accumulatedText: userMessage.type === 'text' ? userMessage.text : `[${userMessage.type}]`,
            latestUserMessage: userMessage,
            latestSavedMessage: savedMsg,
            triggerFunnelNow: triggerNow,
            latestWamid: wamid
          });
        }
      }

    } catch (error) {
      this.logger.error('Erro no webhook:', error);
    }
  }

  // --- FUNÇÃO QUE DISPARA QUANDO O TIMER ACABA ---
  private async flushBuffer(bufferKey: string, tenantConfig: TenantConfig, contact: any) {
    const bufferData = this.messageBuffers.get(bufferKey);
    if (!bufferData) return;
    this.messageBuffers.delete(bufferKey);

    const aggregatedMessage = { ...bufferData.latestUserMessage, text: bufferData.accumulatedText.trim() };

    await this.processMessage(
      tenantConfig,
      contact,
      aggregatedMessage,
      bufferData.latestSavedMessage,
      bufferData.triggerFunnelNow,
      bufferData.latestWamid
    );
  }

  // --- ATUALIZA STATUS DO TEMPLATE E EMITE WEBSOCKET ---
  private async handleTemplateUpdate(data: any) {
    const { message_template_id, status, rejection_reason } = data;
    this.logger.log(`Template ${message_template_id} mudou para ${status}`);

    // Use o Enum do Prisma diretamente
    let newStatus: TemplateStatus = TemplateStatus.DRAFT;
    if (status === 'APPROVED') newStatus = TemplateStatus.APPROVED;
    if (status === 'REJECTED') newStatus = TemplateStatus.REJECTED;
    if (status === 'PAUSED') newStatus = TemplateStatus.PAUSED;
    if (status === 'PENDING') newStatus = TemplateStatus.PENDING;

    // 1. Busca quais templates no banco têm esse ID da Meta
    const templatesToUpdate = await this.prisma.messageTemplate.findMany({
      where: { wabaTemplateId: message_template_id.toString() }
    });

    for (const template of templatesToUpdate) {
      // 2. Atualiza o status no banco
      const updatedTemplate = await this.prisma.messageTemplate.update({
        where: { id: template.id },
        data: {
          status: newStatus, // <--- Agora sem o "as any"
          rejectionReason: rejection_reason || null
        }
      });

      // 3. EMITE O AVISO PARA O FRONTEND VIA WEBSOCKET
      this.eventsGateway.emitTemplateUpdate(template.tenantId, updatedTemplate);
    }
  }

  // =================================================================
  // MÉTODO PRIVADO: handleIncomingMessageContent
  // =================================================================
  private async handleIncomingMessageContent(
    message: any,
    tenantConfig: TenantConfig,
    contactId: string
  ): Promise<MessagePart | null> {

    const msgType = message.type;

    if (msgType === 'text') {
      return { type: 'text', text: message.text.body };
    }

    // TRATAMENTO DE BOTÕES DE TEMPLATE
    if (msgType === 'button') {
      // Quando o cliente clica no botão do template, a Meta manda message.button.text
      return { type: 'text', text: message.button.text };
    }

    if (msgType === 'interactive') {
      if (message.interactive.type === 'list_reply') {
        return { type: 'text', text: message.interactive.list_reply.title };
      }
      if (message.interactive.type === 'button_reply') {
        return { type: 'text', text: message.interactive.button_reply.title };
      }
      return null;
    }

    const mediaTypes = ['audio', 'image', 'video', 'document', 'sticker'];

    if (mediaTypes.includes(msgType)) {
      this.logger.log(`[MEDIA] Processando ${msgType}...`);

      const mediaObj = message[msgType];
      if (!mediaObj || !mediaObj.id) return null;

      const mediaId = mediaObj.id;
      let mimeType = mediaObj.mime_type || 'application/octet-stream';
      let publicUrl = '';
      let base64Data = '';

      try {
        // Usa o token injetado da sessão
        const mediaInfo = await this.whatsappService.getMediaUrl(
          mediaId,
          tenantConfig.metaAccessToken!
        );
        mimeType = mediaInfo.mimeType || mimeType;

        const fileBuffer = await this.whatsappService.downloadMedia(
          mediaInfo.url,
          tenantConfig.metaAccessToken!
        );

        const ext = mimeType.split('/')[1]?.split(';')[0] || 'bin';
        const fileName = `${contactId}-${Date.now()}-received.${ext}`;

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

        publicUrl = await this.storageService.uploadFile(mockFile);
        this.logger.log(`[MEDIA] Salvo no FTP: ${publicUrl}`);

      } catch (err) {
        this.logger.error(`[MEDIA] Erro ao baixar/salvar:`, err);
      }

      return {
        type: msgType,
        text: `[${msgType} recebido]`,
        mediaUrl: publicUrl,
        mimeType: mimeType,
        rawData: base64Data || undefined
      };
    }

    return null;
  }

  // =================================================================
  // MÉTODO PRIVADO: processMessage
  // =================================================================
  private async processMessage(
    tenantConfig: TenantConfig,
    conversationState: ConversationState,
    userMessage: MessagePart,
    savedUserMessage: Message,
    triggerFunnelNow: boolean,
    wamidToMarkRead: string
  ) {
    const userId = conversationState.waId;
    const conversationId = conversationState.id;

    // Usa os dados da sessão injetados
    const phoneNumberId = tenantConfig.phoneNumberId!;
    const tenantAccessToken = tenantConfig.metaAccessToken!;
    const geminiApiKey = tenantConfig.geminiApiKey;

    const markReadSuccess = async () => {
      await this.whatsappService.markMessageAsRead(wamidToMarkRead, tenantAccessToken, phoneNumberId);
    };

    try {
      const tenantProducts = await this.prisma.product.findMany({ where: { tenantId: tenantConfig.id } });
      let product = tenantProducts.find(p => p.id === conversationState.currentProductId);
      let actionTaken = false;

      // 1. Identificação de Produto por Palavras-chave
      if (!product) {
        product = this.findProductByKeywords(userMessage.text, tenantProducts);
        if (product) {
          conversationState.currentProductId = product.id;
          conversationState.status = 'IN_FUNNEL';
          await this.prisma.contact.update({
            where: { id: conversationId },
            data: { currentProductId: product.id, status: 'IN_FUNNEL' }
          });
        }
      }

      // 2. Verificação de Gatilhos de Funis Específicos
      const triggeredFunnels = product?.triggeredFunnels as any[];
      if (!actionTaken && triggeredFunnels) {
        for (const trigger of triggeredFunnels) {
          const isMatch = trigger.trigger_keywords?.some((kw: string) =>
            kw && userMessage.text.toLowerCase().includes(kw.toLowerCase())
          );
          if (isMatch) {
            this.logger.log(`[${conversationId}] Gatilho acionado: ${trigger.name}`);
            await markReadSuccess();
            if (trigger.funnel) {
              await this.executeFunnel(userId, conversationId, trigger.funnel, conversationState, tenantAccessToken, phoneNumberId);
            }
            actionTaken = true;
            break;
          }
        }
      }

      // 3. Execução do Funil Principal de Vendas
      if (!actionTaken && product && conversationState.status === 'IN_FUNNEL' && !conversationState.mainFunnelExecuted) {
        const salesFunnel = product.salesFunnel as any[];
        if (salesFunnel && salesFunnel.length > 0) {
          await markReadSuccess();

          // AQUI: Passa o funil completo para o método de execução, que vai orquestrar tudo (simulação, envios, etc)
          await this.executeFunnel(userId, conversationId, salesFunnel, conversationState, tenantAccessToken, phoneNumberId);

          await this.prisma.contact.update({
            where: { id: conversationId },
            data: { status: 'WAITING_GEMINI', mainFunnelExecuted: true }
          });
          actionTaken = true;
        }
      }

      // Typebot Integration (Step 3.5)
      /* if (!actionTaken && product && product.typebotId) {
        this.logger.log(`[Typebot] Iniciando processamento Typebot para contato ${conversationId}`);
        const handled = await this.typebotService.processMessage(tenantConfig, conversationState, userMessage.text);
        if (handled) {
          this.logger.log(`[Typebot] Mensagem tratada pelo Typebot para contato ${conversationId}. Abortando Gemini.`);
          await markReadSuccess();
          return;
        }
      } */

      // 4. INTEGRAÇÃO COM FILA DE IA (O que mudou)
      if (!actionTaken) {
        if (!geminiApiKey) {
          this.logger.warn(`[${conversationId}] Mensagem recebida, mas Gemini API Key não configurada para este Tenant.`);
          return;
        }

        // Em vez de processar o Gemini aqui e travar o webhook, enviamos para o Redis
        await this.aiQueue.add('process-ai-response', {
          tenantConfig: {
            id: tenantConfig.id,
            botName: tenantConfig.botName,
            companyName: tenantConfig.companyName,
            geminiApiKey: tenantConfig.geminiApiKey,
            geminiPromptTemplate: tenantConfig.geminiPromptTemplate,
            metaAccessToken: tenantConfig.metaAccessToken,
            phoneNumberId: tenantConfig.phoneNumberId,
            webhookUrl: tenantConfig.webhookUrl,
          },
          conversationState: {
            id: conversationState.id,
            waId: conversationState.waId,
            name: conversationState.name,
            currentProductId: conversationState.currentProductId,
          },
          userMessage,
          wamidToMarkRead,
          productData: this.buildProductDataString(product)
        }, {
          attempts: 3,
          backoff: 2000,
          removeOnComplete: true
        });

        this.logger.log(`[${conversationId}] 🤖 Mensagem enviada para a fila de IA (BullMQ).`);
      }

    } catch (error) {
      this.logger.error(`Erro no processMessage:`, error);
    }
  }

  // =================================================================
  // MÉTODOS AUXILIARES (Funil, Save, etc)
  // =================================================================

  private async executeFunnel(userId: string, conversationId: string, steps: any[], conversationState: any, tenantAccessToken: string, phoneNumberId: string) {
    this.logger.log(`[${conversationId}] Executando funil...`);
    const stepsToExecute = steps.sort((a, b) => (a.step || 0) - (b.step || 0));

    const replacePlaceholders = (text: string): string => {
      if (!text) return '';
      const nameToUse = conversationState.name || 'você';
      return text.replace(/\${userName}/g, nameToUse);
    };

    for (const step of stepsToExecute) {
      let messagePayload: MessagePart;

      try {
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

        this.logger.log(`[SIMULAÇÃO] ${action} para ${userId}...`);

        await new Promise((resolve) =>
          setTimeout(resolve, Math.max(step.delayBefore || baseDelay, 1500)),
        );

        const processMediaUpload = async (url: string, filename: string) => {
          this.logger.log(`[FUNIL] Baixando mídia para upload: ${url}`);
          const response = await axios.get(url, { responseType: 'arraybuffer' });
          const buffer = Buffer.from(response.data as any);

          const mockFile: any = {
            buffer: buffer,
            originalname: filename,
            mimetype: response.headers['content-type'],
            size: buffer.length
          };
          return await this.whatsappService.uploadMediaToMeta(mockFile, phoneNumberId, tenantAccessToken);
        };

        if (step.type === 'audio' && mediaUrl) {
          try {
            const mediaId = await processMediaUpload(mediaUrl, 'audio_funnel.mp3');
            await this.whatsappService.sendAudioMessageById(userId, mediaId, tenantAccessToken, phoneNumberId);
            messagePayload = { type: 'audio', text: replacePlaceholders(step.text_fallback || `[Áudio]`), mediaUrl: mediaUrl };
          } catch (err) {
            this.logger.error('[FUNIL] Falha upload audio, tentando URL...', err);
            await this.whatsappService.sendAudioMessage(userId, mediaUrl, tenantAccessToken, phoneNumberId);
            messagePayload = { type: 'audio', text: replacePlaceholders(step.text_fallback || `[Áudio]`), mediaUrl: mediaUrl };
          }

        } else if (step.type === 'image' && mediaUrl) {
          const caption = replacePlaceholders(step.caption || '');
          try {
            const mediaId = await processMediaUpload(mediaUrl, 'image_funnel.jpg');
            await this.whatsappService.sendImageMessageById(userId, mediaId, caption, tenantAccessToken, phoneNumberId);
            messagePayload = { type: 'image', text: caption || `[Imagem]`, mediaUrl: mediaUrl };
          } catch (err) {
            this.logger.error('[FUNIL] Falha upload imagem, tentando URL...', err);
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
            this.logger.error('[FUNIL] Falha upload documento, tentando URL...', err);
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
            this.logger.error('[FUNIL] Falha upload vídeo, tentando URL...', err);
            await this.whatsappService.sendVideoMessage(userId, mediaUrl, caption, tenantAccessToken, phoneNumberId);
            messagePayload = { type: 'video', text: caption || `[Vídeo]`, mediaUrl: mediaUrl };
          }

        } else {
          const content = step.text_fallback || step.content;
          if (!content) continue;

          const processedContent = replacePlaceholders(content);
          await this.whatsappService.sendTextMessage(userId, processedContent, tenantAccessToken, phoneNumberId);
          messagePayload = { type: 'text', text: processedContent };
        }

        await this.saveMessage(conversationId, 'MODEL', messagePayload!);
        await this.prisma.contact.update({
          where: { id: conversationId },
          data: { currentStep: step.step || 0 },
        });

        await new Promise((resolve) =>
          setTimeout(resolve, step.delayAfter || 1200),
        );

      } catch (error) {
        this.logger.error(`[${conversationId}] Erro ao executar passo ${step.step}:`, error);
      }
    }
    this.logger.log(`[${conversationId}] Funil concluído.`);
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

    const message = await this.prisma.message.create({
      data: {
        contactId,
        role,
        body: payload.text,
        type: payload.type || 'text',
        mediaUrl: payload.mediaUrl,
        mimeType: payload.mimeType,
        status: 'sent',
        wamid: wamid || null,
      }
    });

    await this.prisma.contact.update({
      where: { id: contactId },
      data: {
        lastMessageAt: new Date(),
        ...(role === 'USER' && {
          lastUserMessage: payload.text?.substring(0, 100),
        }),
      }
    });


    const contact = await this.prisma.contact.findUnique({
      where: { id: contactId },
      select: { tenantId: true }
    });

    if (contact) {
      this.eventsGateway.emitContactUpdate({
        id: contactId,
        tenantId: contact.tenantId,
        lastMessageAt: new Date(),
      });
    }





    return message;
  }

  // =================================================================
  // INTEGRAÇÃO N8N: Dispara webhook de saída
  // ====================================processWebhookEvent=============================
  private async fireN8nWebhook(tenantConfig: TenantConfig, contact: Contact, messagePayload: MessagePart) {
    if (!tenantConfig.webhookUrl) return;

    try {
      this.logger.log(`[n8n] Disparando Webhook para Tenant ${tenantConfig.id}...`);

      await axios.post(tenantConfig.webhookUrl, {
        event: 'message_received',
        tenant: { id: tenantConfig.id, name: tenantConfig.name },
        contact: { id: contact.id, waId: contact.waId, name: contact.name, tags: contact.tags },
        message: { type: messagePayload.type, text: messagePayload.text, mediaUrl: messagePayload.mediaUrl },
        timestamp: new Date().toISOString()
      }, { timeout: 3000,// Desiste em 3 segundos se o n8n estiver fora
        
        headers: {
          'x-n8n-token': tenantConfig.n8nWebhookToken // Cabeçalho de autenticação do n8n
        }
       }); 

    } catch (error: any) {
      this.logger.warn(`[n8n] Falha ao disparar webhook (n8n pode estar offline). Seguindo fluxo normal.`);
    }
  }

  async closeExpired24hWindows() {
    const limit = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const expired = await this.prisma.contact.updateMany({
      where: {
        is24hWindowOpen: true,
        lastCustomerMessageAt: { lt: limit },
      },
      data: {
        is24hWindowOpen: false,
      },
    });

    if (expired.count > 0) {
      this.logger.log(`🔒 ${expired.count} janelas 24h fechadas`);
    }
  }


}