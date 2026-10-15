import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { WhatsappService } from '../utils/whatsapp/whatsapp.service';
import { EventsGateway } from '../events/events.gateway';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

@Injectable()
export class TypebotService {
  private readonly logger = new Logger(TypebotService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly whatsappService: WhatsappService,
    private readonly eventsGateway: EventsGateway,
    private readonly configService: ConfigService,
  ) {}

  async processMessage(
    tenantConfig: any,
    contact: any,
    userText: string,
    isRetry = false, // 🛡️ Trava definitiva contra loops infinitos
  ): Promise<boolean> {
    const product = await this.prisma.product.findUnique({
      where: { id: contact.currentProductId },
    });

    if (!product || !product.typebotId) {
      this.logger.debug('No product or typebotId found for contact', { contactId: contact.id });
      return false;
    }

    const viewerUrl = this.configService.get<string>('TYPEBOT_VIEWER_URL') || 'http://localhost:8081';
    let sessionId = contact.typebotSessionId;

    try {
      if (!sessionId) {
        this.logger.debug('Starting new Typebot session for contact', { contactId: contact.id, typebotId: product.typebotId });
        const startChatResponse = await axios.post(
          `${viewerUrl}/api/v1/typebots/${product.typebotId}/startChat`,
          {
            isOnlyRegistering: false,
            prefilledVariables: {
              nome: contact.name || 'Cliente',
              telefone: contact.waId,
            },
          },
        );
        sessionId = startChatResponse.data.sessionId;
        contact.typebotSessionId = sessionId; // Atualiza o objeto em memória
        await this.prisma.contact.update({
          where: { id: contact.id },
          data: { typebotSessionId: sessionId },
        });
        this.logger.debug('New Typebot session started', { contactId: contact.id, sessionId });
      }

      this.logger.debug('Continuing Typebot chat', { contactId: contact.id, sessionId, userText });
      const continueChatResponse = await axios.post(
        `${viewerUrl}/api/v1/sessions/${sessionId}/continueChat`,
        { message: userText },
      );

      const { messages } = continueChatResponse.data;
      await this.dispatchTypebotMessages(tenantConfig, contact, messages);

      return true;
    } catch (error: any) {
      this.logger.error('Error processing Typebot message', {
        status: error?.response?.status,
        data: error?.response?.data,
        message: error?.message,
        contactId: contact.id,
        sessionId,
      });

      // ⚠️ Só reinicia se JÁ EXISTIA uma sessão prévia (expirou) E se ainda NÃO for uma retentativa
      if (sessionId && !isRetry && error?.response && (error.response.status === 400 || error.response.status === 404)) {
        this.logger.warn('Typebot session expired or ended, restarting chat once', { contactId: contact.id, sessionId });
        contact.typebotSessionId = null;
        await this.prisma.contact.update({
          where: { id: contact.id },
          data: { typebotSessionId: null },
        });
        // Tenta iniciar do zero uma única vez
        return this.processMessage(tenantConfig, contact, userText, true);
      }

      return false;
    }
  }

  private async dispatchTypebotMessages(tenantConfig: any, contact: any, messages: any[]) {
    if (!messages || !Array.isArray(messages)) return;

    for (const message of messages) {
      await new Promise(resolve => setTimeout(resolve, 1500)); // Delay de simulação e ordenação

      let savedMsg: any;
      let textContent: string | null = null;
      let mediaUrl: string | null = null;

      if (message.type === 'text') {
        if (message.content?.text) {
          textContent = message.content.text;
        } else if (message.content?.richText && Array.isArray(message.content.richText)) {
          textContent = message.content.richText
            .map((block: any) => (block.children || []).map((child: any) => child.text || '').join(''))
            .join('\n');
        }

        if (textContent) {
          await this.whatsappService.sendTextMessage(contact.waId, textContent, tenantConfig.metaAccessToken, tenantConfig.phoneNumberId);
          savedMsg = await this.prisma.message.create({
            data: {
              contactId: contact.id,
              role: 'MODEL',
              status: 'sent',
              body: textContent,
              type: 'text',
            },
          });
        }
      } else if (message.type === 'image') {
        mediaUrl = message.content?.url;
        if (mediaUrl) {
          await this.whatsappService.sendImageMessage(contact.waId, mediaUrl, '', tenantConfig.metaAccessToken, tenantConfig.phoneNumberId);
          savedMsg = await this.prisma.message.create({
            data: {
              contactId: contact.id,
              role: 'MODEL',
              status: 'sent',
              body: '[Imagem]',
              mediaUrl,
              type: 'image',
            },
          });
        }
      } else if (message.type === 'video') {
        mediaUrl = message.content?.url;
        if (mediaUrl) {
          await this.whatsappService.sendVideoMessage(contact.waId, mediaUrl, '', tenantConfig.metaAccessToken, tenantConfig.phoneNumberId);
          savedMsg = await this.prisma.message.create({
            data: {
              contactId: contact.id,
              role: 'MODEL',
              status: 'sent',
              body: '[Vídeo]',
              mediaUrl,
              type: 'video',
            },
          });
        }
      } else if (message.type === 'audio') {
        mediaUrl = message.content?.url;
        if (mediaUrl) {
          await this.whatsappService.sendAudioMessage(contact.waId, mediaUrl, tenantConfig.metaAccessToken, tenantConfig.phoneNumberId);
          savedMsg = await this.prisma.message.create({
            data: {
              contactId: contact.id,
              role: 'MODEL',
              status: 'sent',
              body: '[Áudio]',
              mediaUrl,
              type: 'audio',
            },
          });
        }
      }

      if (savedMsg) {
        this.eventsGateway.emitNewMessage(tenantConfig.id, contact.id, savedMsg);
      }
    }
  }
}