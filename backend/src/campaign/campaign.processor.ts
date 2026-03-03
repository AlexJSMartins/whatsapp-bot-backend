// backend/src/campaign/campaign.processor.ts
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { WhatsappService } from 'src/utils/whatsapp/whatsapp.service';
import { CampaignGateway } from './campaign.gateway';

@Processor('campaign-queue')
@Injectable()
export class CampaignProcessor extends WorkerHost {
  private readonly logger = new Logger(CampaignProcessor.name);

  constructor(
    private prisma: PrismaService,
    private whatsappService: WhatsappService,
    private campaignGateway: CampaignGateway,
  ) {
    super();
  }

  async process(job: Job<any>): Promise<any> {
    const { 
      to, 
      contactId, 
      payload, 
      token, 
      phoneId, 
      bodyForHistory, 
      mediaUrl, 
      messageType,
      templateName,
      batchId,
    } = job.data;

    this.logger.log(`[Campanha] Enviando mensagem para ${to} (Job ID: ${job.id})`);

    try {
      // 1. Envia a mensagem via API da Meta
      // Usamos colchetes ['sendMessagePayload'] caso o método seja privado ou injetado dinamicamente
      await this.whatsappService['sendMessagePayload'](payload, token, phoneId);

      // 2. Salva no histórico de mensagens do banco de dados
      await this.prisma.message.create({
        data: {
          body: bodyForHistory,
          role: 'MODEL',
          status: 'sent',
          mediaUrl: mediaUrl,
          isTemplate: !!templateName,
          templateName: templateName || null,
          contactId: contactId,
          type: messageType,
        },
      });

      // 3. Emite progresso via WebSocket para o frontend (se batchId estiver presente)
      if (batchId) {
        this.campaignGateway.emitProgress(batchId, 'success');
      }

      // 4. ATENÇÃO: Delay de Segurança (Throttling)
      // Essencial para disparos em massa. Aqui esperamos 3 segundos entre cada mensagem
      // para humanizar o disparo e evitar bloqueios da Meta.
      await new Promise(resolve => setTimeout(resolve, 3000));

      return { success: true, to };
    } catch (error: any) {
      this.logger.error(
        `❌ Falha no disparo para ${to}`
      );
      
      // Lógica para emitir FALHA apenas se for a última tentativa do BullMQ
      const maxAttempts = job.opts.attempts || 1;
      if (batchId && job.attemptsMade >= maxAttempts - 1) {
        this.campaignGateway.emitProgress(batchId, 'failed');
      }
      
      // Lançar o erro faz o BullMQ tentar novamente (conforme configurado no Service)
      throw error;
    }
  }
}