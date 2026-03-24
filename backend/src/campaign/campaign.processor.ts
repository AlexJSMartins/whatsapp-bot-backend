// backend/src/campaign/campaign.processor.ts
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { WhatsappService } from 'src/utils/whatsapp/whatsapp.service';
import { CampaignGateway } from './campaign.gateway';
import { EventsGateway } from 'src/events/events.gateway'; // <--- IMPORTAMOS O EVENTS GATEWAY

@Processor('campaign-queue')
@Injectable()
export class CampaignProcessor extends WorkerHost {
  private readonly logger = new Logger(CampaignProcessor.name);

  constructor(
    private prisma: PrismaService,
    private whatsappService: WhatsappService,
    private campaignGateway: CampaignGateway,
    private eventsGateway: EventsGateway, // <--- INJETAMOS AQUI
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
      // 1. Busca o Tenant ID para o WebSocket
      const contact = await this.prisma.contact.findUnique({
        where: { id: contactId },
        select: { tenantId: true }
      });

      if (!contact) {
        throw new Error('Contato não encontrado no banco.');
      }

      // 2. Envia a mensagem via API da Meta
      await this.whatsappService['sendMessagePayload'](payload, token, phoneId);

      // 3. Salva no histórico de mensagens do banco de dados
      const savedMessage = await this.prisma.message.create({
        data: {
          // Se for template e tiver mídia, nós melhoramos a tag para o Frontend saber.
          // Se não, salva o texto ou a tag normal do template.
          body: bodyForHistory,
          role: 'MODEL',
          status: 'sent',
          mediaUrl: mediaUrl || null,
          isTemplate: !!templateName,
          templateName: templateName || null,
          contactId: contactId,
          type: messageType,
        },
      });

      // 4. EMITE O AVISO PARA O CHAT EM TEMPO REAL (MÁGICA AQUI)
      // Usamos a ordem correta: tenantId, contactId, mensagem
      this.eventsGateway.emitNewMessage(contact.tenantId, contactId, savedMessage);

      // Atualiza a barra lateral (última mensagem e hora)
      this.eventsGateway.emitContactUpdate({
        id: contactId,
        tenantId: contact.tenantId,
        lastMessageAt: new Date(),
      });


      // 5. Emite progresso da barra de carregamento para o frontend
      if (batchId) {
        this.campaignGateway.emitProgress(batchId, 'success');
      }

      // 6. ATENÇÃO: Delay de Segurança (Throttling)
      await new Promise(resolve => setTimeout(resolve, 3000));

      return { success: true, to };
    } catch (error: any) {
      this.logger.error(
        `❌ Falha no disparo para ${to}`
      );
      
      const maxAttempts = job.opts.attempts || 1;
      if (batchId && job.attemptsMade >= maxAttempts - 1) {
        this.campaignGateway.emitProgress(batchId, 'failed');
      }
      
      throw error;
    }
  }
}