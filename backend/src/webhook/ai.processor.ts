import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { GeminiService } from 'src/utils/gemini/gemini.service';
import { WhatsappService } from 'src/utils/whatsapp/whatsapp.service';
import { EventsGateway } from 'src/events/events.gateway';
import { Content } from '@google/generative-ai';

@Processor('ai-queue')
@Injectable()
export class AiProcessor extends WorkerHost {
  private readonly logger = new Logger(AiProcessor.name);

  constructor(
    private prisma: PrismaService,
    private geminiService: GeminiService,
    private whatsappService: WhatsappService,
    private eventsGateway: EventsGateway,
  ) {
    super();
  }

  async process(job: Job<any>): Promise<any> {
    const { tenantConfig, conversationState, userMessage, wamidToMarkRead, productData } = job.data;
    const conversationId = conversationState.id;

    this.logger.log(`[Job ${job.id}] 🤖 Processando IA para o contato: ${conversationState.waId}`);

    try {
      // 1. Busca Histórico Recente do Banco para contexto
      const recentMessages = await this.prisma.message.findMany({
        where: { contactId: conversationId },
        orderBy: { timestamp: 'asc' },
        take: 15,
      });

      const historyForGemini: Content[] = recentMessages.map((msg) => ({
        role: msg.role === 'USER' ? 'user' : 'model',
        parts: [{ text: msg.body }],
      }));

      // 2. Monta o Prompt com os dados do Tenant
      const finalSystemPrompt = tenantConfig.geminiPromptTemplate
        ?.replace(/\${botName}/g, tenantConfig.botName || 'Assistente')
        ?.replace(/\${companyName}/g, tenantConfig.companyName || 'Empresa')
        ?.replace(/\${productData}/g, productData || '') || 'Seja um assistente útil e direto.';

      // 3. Chama o Gemini
      const botResponseText = await this.geminiService.getGeminiResponse(
        finalSystemPrompt,
        historyForGemini,
        userMessage,
        tenantConfig.geminiApiKey,
      );

      if (botResponseText) {
        // 4. Marca como lida na Meta
        await this.whatsappService.markMessageAsRead(
          wamidToMarkRead,
          tenantConfig.metaAccessToken,
          tenantConfig.phoneNumberId
        );

        // 5. Envia resposta via WhatsApp
        await this.whatsappService.sendTextMessage(
          conversationState.waId,
          botResponseText,
          tenantConfig.metaAccessToken,
          tenantConfig.phoneNumberId,
        );

        // 6. Salva no Banco de Dados
        const savedMsg = await this.prisma.message.create({
          data: {
            contactId: conversationId,
            role: 'MODEL',
            body: botResponseText,
            type: 'text',
            status: 'sent',
          }
        });

        // 7. Atualiza o status das mensagens do usuário para "respondido"
        await this.prisma.message.updateMany({
          where: { contactId: conversationId, role: 'USER', status: { not: 'respondido' } },
          data: { status: 'respondido' }
        });

        // 8. Notifica o Frontend via Socket
        this.eventsGateway.emitNewMessage(conversationId, savedMsg);
        this.eventsGateway.emitContactUpdate({
          id: conversationId,
          lastMessageAt: new Date(),
        });

        this.logger.log(`[Job ${job.id}] ✅ Resposta da IA enviada com sucesso.`);
      }

      return { success: true };
    } catch (error) {
      this.logger.error(`[Job ${job.id}] ❌ Erro ao processar resposta da IA:`, error.message);
      throw error; // Lança o erro para o BullMQ tentar novamente se configurado
    }
  }
}